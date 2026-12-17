"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, Send } from "lucide-react"
import {
  getMentorshipMessages,
  sendMentorshipMessage,
  type ChatMessage,
} from "@/actions/mentorship-chat"
import { cn } from "@/lib/utils"

// shortcut: polling every 5 s, no realtime. Move to a realtime channel if
// conversations get heavy use (PLAN-MEJORA D6).
const POLL_MS = 5000

/** Appends without duplicates: a sent message can also arrive by polling. */
function merge(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const seen = new Set(current.map((m) => m.id))
  const fresh = incoming.filter((m) => !seen.has(m.id))
  return fresh.length ? [...current, ...fresh] : current
}

export default function MentorshipChat({
  requestId,
  viewerId,
  initialMessages,
}: {
  requestId: string
  viewerId: string
  initialMessages: ChatMessage[]
}) {
  const [messages, setMessages] = useState(initialMessages)
  const [draft, setDraft] = useState("")
  const [error, setError] = useState("")
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const lastAt = messages.at(-1)?.createdAt

  useEffect(() => {
    const tick = async () => {
      if (document.visibilityState !== "visible") return
      const res = await getMentorshipMessages(requestId, lastAt).catch(() => null)
      if (Array.isArray(res)) setMessages((cur) => merge(cur, res))
    }
    const timer = setInterval(tick, POLL_MS)
    return () => clearInterval(timer)
  }, [requestId, lastAt])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages.length])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.trim() || sending) return
    setSending(true)
    setError("")
    const res = await sendMentorshipMessage(requestId, draft).catch(() => ({
      error: "No se pudo enviar el mensaje",
    }))
    if ("error" in res) {
      setError(res.error)
    } else {
      setMessages((cur) => merge(cur, [res]))
      setDraft("")
    }
    setSending(false)
  }

  return (
    <div className="gro-card flex flex-col flex-1 min-h-[60vh] overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-3" aria-live="polite">
        {messages.length === 0 && (
          <p className="text-center text-sm text-muted font-medium py-10">
            Aún no hay mensajes. Preséntate y cuenta en qué quieres trabajar.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.senderId === viewerId
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <p
                className={cn(
                  "max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap break-words",
                  mine ? "bg-accent-gro text-background" : "bg-muted/10"
                )}
              >
                {m.body}
                <time dateTime={m.createdAt} className="block text-[10px] opacity-70 mt-1">
                  {new Date(m.createdAt).toLocaleString("es", { dateStyle: "short", timeStyle: "short" })}
                </time>
              </p>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="border-t border-border-gro p-3 flex gap-2 items-end">
        <label htmlFor="chat-input" className="sr-only">Escribe un mensaje</label>
        <textarea
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              e.currentTarget.form?.requestSubmit()
            }
          }}
          maxLength={2000}
          rows={1}
          placeholder="Escribe un mensaje…"
          className="flex-1 resize-none bg-muted/5 border border-border-gro rounded-xl py-3 px-4 text-sm focus:border-accent-gro outline-none"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          aria-label="Enviar"
          className="gro-btn gro-btn-primary !rounded-xl min-h-11 min-w-11 flex items-center justify-center"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
      {error && <p role="alert" className="text-rose-700 dark:text-rose-500 text-xs font-bold text-center pb-3">{error}</p>}
    </div>
  )
}
