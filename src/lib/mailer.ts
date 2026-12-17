import { logger } from "@/lib/logger"

/**
 * Single email transport. Server-only: never import from a "use server" module's
 * exports or from client code.
 *
 * With BREVO_API_KEY set it sends through Brevo's HTTP API (no SDK needed).
 * Brevo's free plan (300/day) only needs a verified sender address, no domain.
 * Without it, development prints the message to the console so the flow can be
 * tested locally; production logs an error and reports failure.
 */
export async function sendEmail({
  to,
  subject,
  text,
}: {
  to: string
  subject: string
  text: string
}): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      logger.error("mailer.not_configured")
      return false
    }
    console.info(`\n[mailer:dev] To: ${to}\nSubject: ${subject}\n\n${text}\n`)
    return true
  }

  try {
    const from = process.env.EMAIL_FROM
    if (!from) {
      logger.error("mailer.not_configured")
      return false
    }
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: "GroCode", email: from },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    })
    if (!res.ok) {
      logger.error("mailer.send_failed", { status: res.status })
      return false
    }
    return true
  } catch (error) {
    logger.error("mailer.send_failed", { error })
    return false
  }
}

/** Absolute URL for links inside emails. */
export function appUrl(path: string): string {
  const base = process.env.AUTH_URL ?? "http://localhost:3000"
  return new URL(path, base).toString()
}
