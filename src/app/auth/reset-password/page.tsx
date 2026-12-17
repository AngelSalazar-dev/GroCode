"use client"

import { resetPassword } from "@/actions/password-reset"
import Link from "next/link"
import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? ""
  const router = useRouter()
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    if (formData.get("password") !== formData.get("confirm")) {
      setError("Las contraseñas no coinciden")
      return
    }
    setIsLoading(true)
    setError("")
    formData.set("token", token)
    try {
      const result = await resetPassword(formData)
      if ("error" in result) {
        setError(result.error)
        setIsLoading(false)
      } else {
        router.push("/auth/signin?reset=true")
      }
    } catch {
      setError("Ocurrió un error inesperado. Inténtalo de nuevo.")
      setIsLoading(false)
    }
  }

  if (!token) {
    return (
      <p role="alert" className="text-sm font-medium text-center">
        Falta el enlace de recuperación.{" "}
        <Link href="/auth/forgot-password" className="text-accent-gro font-bold hover:underline">Pide uno nuevo</Link>
      </p>
    )
  }

  const inputClass =
    "w-full bg-muted/5 border border-border-gro rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-accent-gro/10 focus:border-accent-gro outline-none transition-all"

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-muted">Contraseña nueva</label>
        <input id="password" name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={inputClass} />
      </div>
      <div className="space-y-2">
        <label htmlFor="confirm" className="text-xs font-bold uppercase tracking-wider text-muted">Repite la contraseña</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={inputClass} />
      </div>
      {error && <p role="alert" className="text-rose-700 dark:text-rose-500 text-xs font-bold text-center">{error}</p>}
      <button disabled={isLoading} className="w-full gro-btn gro-btn-primary !py-3.5 !rounded-xl">
        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Guardar contraseña"}
      </button>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-[420px] space-y-8">
        <h1 className="text-3xl font-black tracking-tight text-center">Elige una contraseña nueva</h1>
        <div className="gro-card p-10 shadow-2xl">
          <Suspense>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
