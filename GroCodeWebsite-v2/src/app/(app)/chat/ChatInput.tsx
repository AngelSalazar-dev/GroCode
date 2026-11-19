"use client";

import { useState } from "react";
import { sendChatMessage } from "@/app/actions/chat";

export default function ChatInput({
  channelId,
  channelName,
}: {
  channelId: string;
  channelName: string;
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function onSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const content = message.trim();
    if (!content || sending) return;
    setError(null);
    setSending(true);
    const result = await sendChatMessage(channelId, content);
    setSending(false);
    if (!result.success) {
      setError(result.error ?? "Could not send your message.");
      return;
    }
    setMessage("");
  }

  return (
    <div style={{ borderTop: "1px solid var(--border)", background: "var(--card)" }}>
      <form className="chat-input" style={{ borderTop: 0 }} onSubmit={onSend}>
        <input
          className="input"
          placeholder={`Write in ${channelName}…`}
          aria-label="Message"
          autoComplete="off"
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button className="btn btn-white" type="submit" disabled={sending || !message.trim()}>
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
      {error && <p className="hint err" style={{ padding: "0 16px 10px" }}>{error}</p>}
    </div>
  );
}
