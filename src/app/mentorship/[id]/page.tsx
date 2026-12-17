import Link from "next/link"
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { auth } from "@/auth/auth"
import { prisma } from "@/lib/prisma"
import { RequestStatus } from "@/generated-v2/client"
import { getMentorshipMessages } from "@/actions/mentorship-chat"
import MentorshipChat from "@/components/mentorship/MentorshipChat"

export const metadata: Metadata = { title: "Mentoría", robots: { index: false, follow: false } }

export default async function MentorshipChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  const userId = session?.user?.id
  if (!userId) redirect(`/auth/signin?callbackUrl=/mentorship/${id}`)

  const request = await prisma.mentorshipRequest.findUnique({
    where: { id },
    select: {
      status: true,
      juniorId: true,
      seniorId: true,
      junior: { select: { id: true, name: true } },
      senior: { select: { id: true, name: true } },
    },
  })
  // Same 404 for "does not exist" and "not yours", so ids cannot be probed.
  if (
    !request ||
    request.status !== RequestStatus.ACCEPTED ||
    (request.juniorId !== userId && request.seniorId !== userId)
  ) {
    notFound()
  }

  const initial = await getMentorshipMessages(id)
  const other = request.juniorId === userId ? request.senior : request.junior

  return (
    <div className="max-w-2xl w-full mx-auto px-6 py-8 flex flex-col gap-4 flex-1">
      <div className="flex items-center gap-3">
        <Link href="/mentorship" aria-label="Volver a mis mentorías" className="p-2 min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-muted/10">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-black tracking-tight">
          Mentoría con{" "}
          <Link href={`/profile/${other.id}`} className="hover:underline">{other.name ?? "Usuario"}</Link>
        </h1>
      </div>
      <MentorshipChat
        requestId={id}
        viewerId={userId}
        initialMessages={Array.isArray(initial) ? initial : []}
      />
    </div>
  )
}
