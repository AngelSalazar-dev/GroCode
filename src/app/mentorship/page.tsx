import Link from "next/link"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { MessageSquare } from "lucide-react"
import { auth } from "@/auth/auth"
import { prisma } from "@/lib/prisma"
import { RequestStatus } from "@/generated-v2/client"

export const metadata: Metadata = { title: "Mis mentorías" }

export default async function MentorshipListPage() {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) redirect("/auth/signin?callbackUrl=/mentorship")

  const requests = await prisma.mentorshipRequest.findMany({
    where: {
      status: RequestStatus.ACCEPTED,
      OR: [{ juniorId: userId }, { seniorId: userId }],
    },
    orderBy: { respondedAt: "desc" },
    take: 100,
    select: {
      id: true,
      juniorId: true,
      junior: { select: { name: true } },
      senior: { select: { name: true } },
    },
  })

  return (
    <div className="max-w-2xl w-full mx-auto px-6 py-10 space-y-6">
      <h1 className="text-3xl font-black tracking-tight">Mis mentorías</h1>
      {requests.length === 0 ? (
        <p className="text-muted font-medium">
          Aún no tienes mentorías activas.{" "}
          <Link href="/mentors" className="text-accent-gro font-bold hover:underline">Busca un mentor</Link>
        </p>
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => {
            const iAmJunior = r.juniorId === userId
            const other = iAmJunior ? r.senior.name : r.junior.name
            return (
              <li key={r.id}>
                <Link href={`/mentorship/${r.id}`} className="gro-card p-5 flex items-center gap-3 hover:border-accent-gro transition-colors">
                  <MessageSquare className="w-5 h-5 text-accent-gro shrink-0" />
                  <span className="font-bold">{other ?? "Usuario"}</span>
                  <span className="text-xs text-muted font-semibold ml-auto">
                    {iAmJunior ? "Tu mentor" : "Tu mentoreado"}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
