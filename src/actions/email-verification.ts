"use server"

import { auth } from "@/auth/auth"
import { prisma } from "@/lib/prisma"
import { limit } from "@/lib/rate-limit"
import { sendVerificationEmail } from "@/lib/tokens"
import { logger } from "@/lib/logger"

/** null when signed out. Read from the DB, not the JWT, so it updates at once. */
export async function getEmailVerificationStatus(): Promise<{ verified: boolean } | null> {
  const session = await auth()
  if (!session?.user?.id) return null

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { emailVerified: true, email: true },
  })
  // No email on file (cannot verify) counts as nothing to nag about.
  return { verified: !user?.email || !!user.emailVerified }
}

export async function resendVerificationEmail(): Promise<{ error: string } | { success: true }> {
  const session = await auth()
  if (!session?.user?.id) return { error: "No autorizado" }

  if (!limit(`verify-resend:${session.user.id}`, 3, 60 * 60 * 1000).ok) {
    return { error: "Ya enviamos varios correos. Revisa tu bandeja o inténtalo en una hora." }
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { email: true, emailVerified: true },
    })
    if (!user?.email || user.emailVerified) return { success: true }

    const sent = await sendVerificationEmail(user.email)
    return sent ? { success: true } : { error: "No se pudo enviar el correo, inténtalo más tarde" }
  } catch (error) {
    logger.error("resendVerificationEmail.failed", { error })
    return { error: "No se pudo enviar el correo, inténtalo más tarde" }
  }
}
