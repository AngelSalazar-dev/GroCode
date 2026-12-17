"use server"

import { auth } from "@/auth/auth"
import { prisma } from "@/lib/prisma"
import { limit } from "@/lib/rate-limit"
import { notify } from "@/lib/notifications"
import { logger } from "@/lib/logger"
import { RequestStatus } from "@/generated-v2/client"

const MAX_BODY = 2000
/** A new notification only when the conversation was quiet this long. */
const NOTIFY_QUIET_MS = 15 * 60 * 1000

export type ChatMessage = { id: string; body: string; senderId: string; createdAt: string }

/** The request if the viewer is one of its two participants and it was accepted. */
async function openConversation(requestId: string) {
  const session = await auth()
  const userId = session?.user?.id
  if (!userId || typeof requestId !== "string") return null

  const request = await prisma.mentorshipRequest.findUnique({
    where: { id: requestId },
    select: { id: true, juniorId: true, seniorId: true, status: true },
  })
  if (!request || request.status !== RequestStatus.ACCEPTED) return null
  if (request.juniorId !== userId && request.seniorId !== userId) return null

  return { request, userId, userName: session.user.name }
}

/** Messages newer than `after` (ISO string), oldest first. Polled by the client. */
export async function getMentorshipMessages(
  requestId: string,
  after?: string
): Promise<ChatMessage[] | { error: string }> {
  const convo = await openConversation(requestId)
  if (!convo) return { error: "Conversación no disponible" }

  const since = after ? new Date(after) : null
  const rows = await prisma.mentorshipMessage.findMany({
    where: {
      requestId,
      ...(since && !Number.isNaN(since.getTime()) ? { createdAt: { gt: since } } : {}),
    },
    // Newest 200, reversed below: an old conversation never loads unbounded.
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, body: true, senderId: true, createdAt: true },
  })

  return rows.reverse().map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))
}

export async function sendMentorshipMessage(
  requestId: string,
  body: string
): Promise<ChatMessage | { error: string }> {
  const text = typeof body === "string" ? body.trim() : ""
  if (!text) return { error: "El mensaje está vacío" }
  if (text.length > MAX_BODY) return { error: `Máximo ${MAX_BODY} caracteres` }

  const convo = await openConversation(requestId)
  if (!convo) return { error: "Conversación no disponible" }
  const { request, userId, userName } = convo

  if (!limit(`mentorship-msg:${userId}`, 30, 60 * 1000).ok) {
    return { error: "Vas muy rápido. Espera un momento." }
  }

  try {
    const previous = await prisma.mentorshipMessage.findFirst({
      where: { requestId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    })

    const message = await prisma.mentorshipMessage.create({
      data: { requestId, senderId: userId, body: text },
      select: { id: true, body: true, senderId: true, createdAt: true },
    })

    if (!previous || Date.now() - previous.createdAt.getTime() > NOTIFY_QUIET_MS) {
      await notify({
        type: "mentorship",
        content: `${userName ?? "Tu contacto"} te escribió en la mentoría.`,
        link: `/mentorship/${requestId}`,
        userId: userId === request.juniorId ? request.seniorId : request.juniorId,
        fromUserId: userId,
      })
    }

    return { ...message, createdAt: message.createdAt.toISOString() }
  } catch (error) {
    logger.error("sendMentorshipMessage.failed", { error })
    return { error: "No se pudo enviar el mensaje" }
  }
}
