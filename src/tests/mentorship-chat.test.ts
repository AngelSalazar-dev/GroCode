import { describe, it, expect, beforeEach, vi, type Mock } from "vitest"

/** I8: only the two participants of an ACCEPTED request can read or write. */

vi.mock("@/lib/prisma", () => ({
  prisma: {
    mentorshipRequest: { findUnique: vi.fn() },
    mentorshipMessage: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
  },
}))
vi.mock("@/auth/auth", () => ({ auth: vi.fn() }))
vi.mock("@/lib/notifications", () => ({ notify: vi.fn(async () => null) }))

const { auth } = await import("@/auth/auth")
const { prisma } = await import("@/lib/prisma")
const { notify } = await import("@/lib/notifications")
const { getMentorshipMessages, sendMentorshipMessage } = await import(
  "@/actions/mentorship-chat"
)
const { resetRateLimits } = await import("@/lib/rate-limit")

const as = (id: string) => (auth as Mock).mockResolvedValue({ user: { id, name: id } })
const request = (status = "ACCEPTED") =>
  (prisma.mentorshipRequest.findUnique as Mock).mockResolvedValue({
    id: "r1",
    juniorId: "junior",
    seniorId: "senior",
    status,
  })

beforeEach(() => {
  vi.clearAllMocks()
  resetRateLimits()
  as("junior")
  request()
  ;(prisma.mentorshipMessage.findMany as Mock).mockResolvedValue([])
  ;(prisma.mentorshipMessage.findFirst as Mock).mockResolvedValue(null)
  ;(prisma.mentorshipMessage.create as Mock).mockImplementation(async ({ data }) => ({
    id: "m1",
    body: data.body,
    senderId: data.senderId,
    createdAt: new Date("2026-11-26T10:00:00Z"),
  }))
})

describe("mentorship chat", () => {
  it("un tercero no puede leer ni escribir", async () => {
    as("intruso")

    expect(await getMentorshipMessages("r1")).toHaveProperty("error")
    expect(await sendMentorshipMessage("r1", "hola")).toHaveProperty("error")
    expect(prisma.mentorshipMessage.create).not.toHaveBeenCalled()
  })

  it("una solicitud pendiente no abre conversación", async () => {
    request("PENDING")

    expect(await sendMentorshipMessage("r1", "hola")).toHaveProperty("error")
  })

  it("sin sesión no hay acceso", async () => {
    ;(auth as Mock).mockResolvedValue(null)

    expect(await getMentorshipMessages("r1")).toHaveProperty("error")
  })

  it("el junior envía y se notifica al senior", async () => {
    const result = await sendMentorshipMessage("r1", "  hola  ")

    expect(result).toMatchObject({ body: "hola", senderId: "junior" })
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "senior", link: "/mentorship/r1" })
    )
  })

  it("no notifica cada mensaje de una conversación activa", async () => {
    ;(prisma.mentorshipMessage.findFirst as Mock).mockResolvedValue({ createdAt: new Date() })

    await sendMentorshipMessage("r1", "otro")

    expect(notify).not.toHaveBeenCalled()
  })

  it("rechaza mensajes vacíos o demasiado largos", async () => {
    expect(await sendMentorshipMessage("r1", "   ")).toHaveProperty("error")
    expect(await sendMentorshipMessage("r1", "x".repeat(2001))).toHaveProperty("error")
  })

  it("devuelve los mensajes del más antiguo al más nuevo", async () => {
    const at = (iso: string) => new Date(iso)
    ;(prisma.mentorshipMessage.findMany as Mock).mockResolvedValue([
      { id: "b", body: "2", senderId: "senior", createdAt: at("2026-11-26T10:01:00Z") },
      { id: "a", body: "1", senderId: "junior", createdAt: at("2026-11-26T10:00:00Z") },
    ])

    const result = await getMentorshipMessages("r1")

    expect(Array.isArray(result) && result.map((m) => m.id)).toEqual(["a", "b"])
  })
})
