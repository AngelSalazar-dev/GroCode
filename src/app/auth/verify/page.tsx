import Link from "next/link"
import type { Metadata } from "next"
import { prisma } from "@/lib/prisma"
import { consumeToken } from "@/lib/tokens"
import { logger } from "@/lib/logger"

export const metadata: Metadata = {
  title: "Verificar email",
  robots: { index: false, follow: false },
}

async function verify(token: string | undefined): Promise<boolean> {
  if (!token) return false
  try {
    const email = await consumeToken("verify", token)
    if (!email) return false
    const { count } = await prisma.user.updateMany({
      where: { email },
      data: { emailVerified: new Date() },
    })
    return count > 0
  } catch (error) {
    logger.error("verifyEmail.failed", { error })
    return false
  }
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  const ok = await verify(token)

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="gro-card p-10 max-w-[420px] w-full text-center space-y-4">
        <h1 className="text-2xl font-black tracking-tight">
          {ok ? "Email verificado" : "Enlace no válido"}
        </h1>
        <p className="text-muted text-sm font-medium">
          {ok
            ? "Listo, tu cuenta está confirmada."
            : "El enlace caducó o ya se usó. Inicia sesión y pide uno nuevo desde el aviso superior."}
        </p>
        <Link href="/feed" className="gro-btn gro-btn-primary inline-flex !rounded-xl">
          Ir al feed
        </Link>
      </div>
    </div>
  )
}
