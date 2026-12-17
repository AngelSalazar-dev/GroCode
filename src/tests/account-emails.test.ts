import { describe, it, expect, beforeEach, vi, type Mock } from "vitest"

/**
 * I5 + I6: one-time tokens, password reset and the verification flow.
 * VerificationToken is backed by an in-memory array so reuse and expiry are
 * exercised against real delete semantics, not stubbed return values.
 */

type Row = { identifier: string; token: string; expires: Date }
let rows: Row[] = []

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    verificationToken: {
      deleteMany: vi.fn(async ({ where }: { where: Partial<Row> }) => {
        const before = rows.length
        rows = rows.filter(
          (r) => !Object.entries(where).every(([k, v]) => r[k as keyof Row] === v)
        )
        return { count: before - rows.length }
      }),
      create: vi.fn(async ({ data }: { data: Row }) => {
        rows.push(data)
        return data
      }),
      findUnique: vi.fn(async ({ where }: { where: { token: string } }) =>
        rows.find((r) => r.token === where.token) ?? null
      ),
    },
    user: { findUnique: vi.fn(), updateMany: vi.fn() },
  },
}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-real-ip": "203.0.113.9" })),
}))
// `after` callbacks are not awaited by the action; collect them so tests can.
const pending = vi.hoisted(() => [] as unknown[])
vi.mock("next/server", () => ({ after: (cb: () => unknown) => pending.push(cb()) }))
const flushAfter = () => Promise.all(pending.splice(0))
vi.mock("bcryptjs", () => ({ default: { hash: vi.fn(async (v: string) => `hashed:${v}`) } }))
vi.mock("@/lib/mailer", () => ({
  sendEmail: vi.fn(async () => true),
  appUrl: (p: string) => `http://test${p}`,
}))

const { prisma } = await import("@/lib/prisma")
const { sendEmail } = await import("@/lib/mailer")
const { issueToken, consumeToken } = await import("@/lib/tokens")
const { requestPasswordReset, resetPassword } = await import("@/actions/password-reset")
const { resetRateLimits } = await import("@/lib/rate-limit")

const form = (data: Record<string, string>) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(data)) fd.set(k, v)
  return fd
}

/** Token string from the last email the mailer was asked to send. */
const lastEmailedToken = () => {
  const text = (sendEmail as Mock).mock.calls.at(-1)![0].text as string
  return text.match(/token=([0-9a-f]{64})/)![1]
}

beforeEach(() => {
  rows = []
  vi.clearAllMocks()
  resetRateLimits()
  ;(prisma.user.updateMany as Mock).mockResolvedValue({ count: 1 })
})

describe("tokens de un solo uso", () => {
  it("devuelve el email una vez y luego rechaza el reuso", async () => {
    const token = await issueToken("reset", "ana@x.com", 60_000)

    expect(await consumeToken("reset", token)).toBe("ana@x.com")
    expect(await consumeToken("reset", token)).toBeNull()
  })

  it("rechaza un token caducado", async () => {
    const token = await issueToken("reset", "ana@x.com", -1)

    expect(await consumeToken("reset", token)).toBeNull()
  })

  it("un token de verificación no sirve para resetear", async () => {
    const token = await issueToken("verify", "ana@x.com", 60_000)

    expect(await consumeToken("reset", token)).toBeNull()
  })

  it("emitir uno nuevo invalida el anterior", async () => {
    const first = await issueToken("reset", "ana@x.com", 60_000)
    await issueToken("reset", "ana@x.com", 60_000)

    expect(await consumeToken("reset", first)).toBeNull()
  })

  it("guarda el hash, no el token", async () => {
    const token = await issueToken("reset", "ana@x.com", 60_000)

    expect(rows[0].token).not.toBe(token)
  })
})

describe("requestPasswordReset", () => {
  it("email desconocido: misma respuesta y no envía nada", async () => {
    ;(prisma.user.findUnique as Mock).mockResolvedValue(null)

    const result = await requestPasswordReset(form({ email: "nadie@x.com" }))
    await flushAfter()

    expect(result).toEqual({ success: true })
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it("email existente: misma respuesta y envía el enlace", async () => {
    ;(prisma.user.findUnique as Mock).mockResolvedValue({ id: "u1" })

    const result = await requestPasswordReset(form({ email: " Ana@X.com " }))
    await flushAfter()

    expect(result).toEqual({ success: true })
    expect((sendEmail as Mock).mock.calls[0][0].to).toBe("ana@x.com")
  })

  it("limita las peticiones por email", async () => {
    ;(prisma.user.findUnique as Mock).mockResolvedValue(null)
    for (let i = 0; i < 3; i++) await requestPasswordReset(form({ email: "ana@x.com" }))

    const result = await requestPasswordReset(form({ email: "ana@x.com" }))
    await flushAfter()

    expect(result).toHaveProperty("error")
  })
})

describe("resetPassword", () => {
  const requestLink = async () => {
    ;(prisma.user.findUnique as Mock).mockResolvedValue({ id: "u1" })
    await requestPasswordReset(form({ email: "ana@x.com" }))
    await flushAfter()
    return lastEmailedToken()
  }

  it("cambia la contraseña con un token válido", async () => {
    const token = await requestLink()

    const result = await resetPassword(form({ token, password: "nueva-segura" }))

    expect(result).toEqual({ success: true })
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { email: "ana@x.com" },
      data: { password: "hashed:nueva-segura" },
    })
  })

  it("rechaza una contraseña corta sin gastar el token", async () => {
    const token = await requestLink()

    expect(await resetPassword(form({ token, password: "corta" }))).toHaveProperty("error")
    expect(await resetPassword(form({ token, password: "ahora-si-larga" }))).toEqual({
      success: true,
    })
  })

  it("rechaza un token reutilizado", async () => {
    const token = await requestLink()
    await resetPassword(form({ token, password: "nueva-segura" }))

    expect(await resetPassword(form({ token, password: "otra-segura" }))).toHaveProperty("error")
  })

  it("rechaza un token inventado", async () => {
    const result = await resetPassword(form({ token: "a".repeat(64), password: "nueva-segura" }))

    expect(result).toHaveProperty("error")
    expect(prisma.user.updateMany).not.toHaveBeenCalled()
  })
})
