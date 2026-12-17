"use server"

import { prisma } from "@/lib/prisma"
import { headers } from "next/headers"
import { after } from "next/server"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { getClientIp, limit } from "@/lib/rate-limit"
import { normalizeEmail } from "@/lib/email"
import { consumeToken, sendPasswordResetEmail } from "@/lib/tokens"
import { logger } from "@/lib/logger"

const WINDOW_MS = 15 * 60 * 1000

export type PasswordResetResult = { error: string } | { success: true }

/** Same answer whether or not the email exists, so it cannot enumerate accounts. */
const GENERIC_OK: PasswordResetResult = { success: true }

export async function requestPasswordReset(formData: FormData): Promise<PasswordResetResult> {
  const parsed = z.string().trim().email().max(254).safeParse(formData.get("email"))
  if (!parsed.success) return { error: "Email inválido" }
  const email = normalizeEmail(parsed.data)

  const ip = getClientIp(await headers())
  for (const [bucket, max] of [[`reset:ip:${ip}`, 5], [`reset:email:${email}`, 3]] as const) {
    if (!limit(bucket, max, WINDOW_MS).ok) {
      return { error: "Demasiados intentos. Inténtalo de nuevo en unos minutos." }
    }
  }

  // Runs after the response is sent, so an existing email does not answer
  // measurably slower than an unknown one.
  after(async () => {
    try {
      const user = await prisma.user.findUnique({ where: { email }, select: { id: true } })
      if (user) await sendPasswordResetEmail(email)
    } catch (error) {
      logger.error("requestPasswordReset.failed", { error })
    }
  })

  return GENERIC_OK
}

const PasswordSchema = z
  .string()
  .min(8, "La contraseña debe tener mínimo 8 caracteres")
  .max(128, "La contraseña no puede superar los 128 caracteres")

export async function resetPassword(formData: FormData): Promise<PasswordResetResult> {
  // Validate first: a typo in the new password must not burn the token.
  const password = PasswordSchema.safeParse(formData.get("password"))
  if (!password.success) {
    return { error: password.error.issues[0]?.message ?? "Contraseña inválida" }
  }

  const ip = getClientIp(await headers())
  if (!limit(`reset-confirm:ip:${ip}`, 10, WINDOW_MS).ok) {
    return { error: "Demasiados intentos. Inténtalo de nuevo en unos minutos." }
  }

  try {
    const email = await consumeToken("reset", String(formData.get("token") ?? ""))
    if (!email) return { error: "El enlace no es válido o ha caducado. Pide uno nuevo." }

    const hashed = await bcrypt.hash(password.data, 12)
    const { count } = await prisma.user.updateMany({
      where: { email },
      data: { password: hashed },
    })
    if (count === 0) return { error: "El enlace no es válido o ha caducado. Pide uno nuevo." }

    // Opening the emailed link also proves ownership of the address.
    await prisma.user.updateMany({
      where: { email, emailVerified: null },
      data: { emailVerified: new Date() },
    })

    return { success: true }
  } catch (error) {
    logger.error("resetPassword.failed", { error })
    return { error: "No se pudo cambiar la contraseña, inténtalo de nuevo" }
  }
}
