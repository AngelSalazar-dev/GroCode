"use client"

import { useSession } from "next-auth/react"
import { useEffect, useState } from "react"
import { getEmailVerificationStatus, resendVerificationEmail } from "@/actions/email-verification"

/**
 * Soft verification policy: unverified users can use the app, but see this
 * until they confirm. Checked once per full page load; the emailed link is a
 * full load, so the banner is gone right after verifying.
 */
export default function VerifyEmailBanner() {
  const { status } = useSession()
  const [show, setShow] = useState(false)
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (status !== "authenticated") return
    getEmailVerificationStatus()
      .then((s) => setShow(!!s && !s.verified))
      .catch(() => {})
  }, [status])

  if (!show) return null

  const resend = async () => {
    setSending(true)
    const result = await resendVerificationEmail().catch(() => ({ error: "No se pudo enviar el correo" }))
    setMessage("error" in result ? result.error : "Correo enviado. Revisa tu bandeja.")
    setSending(false)
  }

  return (
    <div role="status" className="bg-amber-500/10 border-b border-amber-500/20 text-amber-800 dark:text-amber-400 text-xs font-bold">
      <div className="max-w-[1400px] mx-auto px-6 py-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span>{message || "Confirma tu email para postular a Senior y proteger tu cuenta."}</span>
        {!message && (
          <button onClick={resend} disabled={sending} className="underline min-h-11 disabled:opacity-50">
            {sending ? "Enviando…" : "Reenviar correo"}
          </button>
        )}
      </div>
    </div>
  )
}
