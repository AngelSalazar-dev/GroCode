import { createHash, randomBytes } from "node:crypto"
import { prisma } from "@/lib/prisma"
import { appUrl, sendEmail } from "@/lib/mailer"

export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000
export const RESET_TTL_MS = 60 * 60 * 1000

/**
 * One-time email tokens stored in `VerificationToken`.
 *
 * `identifier` is "<purpose>:<email>". Only the SHA-256 of the token is stored,
 * so a database leak does not hand out working reset links.
 */
export type TokenPurpose = "reset" | "verify"

const hash = (token: string) => createHash("sha256").update(token).digest("hex")

/** Issues a fresh token, invalidating any previous one for the same purpose and email. */
export async function issueToken(
  purpose: TokenPurpose,
  email: string,
  ttlMs: number
): Promise<string> {
  const identifier = `${purpose}:${email}`
  const token = randomBytes(32).toString("hex")

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: { identifier, token: hash(token), expires: new Date(Date.now() + ttlMs) },
    }),
  ])

  return token
}

/**
 * Consumes a token: returns the email it was issued for, or null if it is
 * unknown, of another purpose, or expired. A token works at most once.
 */
export async function consumeToken(
  purpose: TokenPurpose,
  token: string
): Promise<string | null> {
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return null

  const prefix = `${purpose}:`
  const row = await prisma.verificationToken.findUnique({
    where: { token: hash(token) },
    select: { identifier: true, expires: true },
  })
  if (!row || !row.identifier.startsWith(prefix)) return null

  // Only the request whose delete removes the row wins: two concurrent uses
  // cannot both succeed. Expired tokens are deleted too, then rejected.
  const { count } = await prisma.verificationToken.deleteMany({
    where: { token: hash(token) },
  })
  if (count === 0 || row.expires.getTime() <= Date.now()) return null

  return row.identifier.slice(prefix.length)
}

export async function sendVerificationEmail(email: string): Promise<boolean> {
  const token = await issueToken("verify", email, VERIFY_TTL_MS)
  return sendEmail({
    to: email,
    subject: "Confirma tu email en GroCode",
    text:
      `Confirma tu email abriendo este enlace (caduca en 24 horas):\n\n` +
      `${appUrl(`/auth/verify?token=${token}`)}\n\n` +
      `Si no creaste una cuenta en GroCode, ignora este mensaje.`,
  })
}

export async function sendPasswordResetEmail(email: string): Promise<boolean> {
  const token = await issueToken("reset", email, RESET_TTL_MS)
  return sendEmail({
    to: email,
    subject: "Restablece tu contraseña de GroCode",
    text:
      `Para elegir una contraseña nueva abre este enlace (caduca en 1 hora):\n\n` +
      `${appUrl(`/auth/reset-password?token=${token}`)}\n\n` +
      `Si no lo pediste tú, ignora este mensaje: tu contraseña no cambia.`,
  })
}
