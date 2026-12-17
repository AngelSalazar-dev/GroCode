"use client"

import { requestPasswordReset } from "@/actions/password-reset"
import Link from "next/link"
import { useState } from "react"
import { Loader2 } from "lucide-react"

export default function ForgotPasswordPage() {
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    try {
      const result = await requestPasswordReset(new FormData(e.currentTarget))
      if ("error" in result) setError(result.error)
      else setSent(true)
    } catch {
      setError("Ocurrió un error inesperado. Inténtalo de nuevo.")
    }
    setIsLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-[420px] space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-black tracking-tight">¿Olvidaste tu contraseña?</h1>
          <p className="text-muted font-medium">Te enviamos un enlace para elegir una nueva.</p>
        </div>

        <div className="gro-card p-10 space-y-6 shadow-2xl">
          {sent ? (
            <p role="status" className="text-sm font-medium text-center">
              Si existe una cuenta con ese email, recibirás un enlace en unos minutos. Caduca en 1 hora.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-muted">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="tu@email.com"
                  className="w-full bg-muted/5 border border-border-gro rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-accent-gro/10 focus:border-accent-gro outline-none transition-all"
                />
              </div>
              {error && <p role="alert" className="text-rose-700 dark:text-rose-500 text-xs font-bold text-center">{error}</p>}
              <button disabled={isLoading} className="w-full gro-btn gro-btn-primary !py-3.5 !rounded-xl">
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Enviar enlace"}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-sm font-medium text-muted">
          <Link href="/auth/signin" className="text-accent-gro font-bold hover:underline">Volver a iniciar sesión</Link>
        </p>
      </div>
    </div>
  )
}
