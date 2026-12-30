"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LockKeyhole, Send, Sparkles } from "lucide-react";

type ChatMessage = { id: string; role: "user" | "assistant"; content: string; created_at: string; moderation_status?: string };
type Props = { companionId: string; companionName: string; initialConversationId: string | null; initialMessages: ChatMessage[] };

export default function ChatPanel({ companionId, companionName, initialConversationId, initialMessages }: Props) {
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("Your messages are saved to your private account. AI replies are not active yet.");
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true); setError(""); setDraft("");
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companionId, conversationId, content })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      setDraft(content);
      setError(result.error || "Something went wrong. Please try again.");
    } else {
      setConversationId(result.conversationId);
      setMessages(current => [...current, result.message, ...(result.assistantMessage ? [result.assistantMessage] : [])]);
      setNotice(result.notice || "Message saved.");
    }
    setSending(false);
  }

  return <main className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-6 sm:px-6 sm:py-10">
    <div className="mb-5 flex items-center justify-between gap-3">
      <Link href={`/workspace/companions/${companionId}`} className="inline-flex items-center gap-2 text-xs text-[#cdb4df] hover:text-white"><ArrowLeft size={15}/> Companion profile</Link>
      <span className="inline-flex items-center gap-1.5 text-[10px] text-[#8d8798]"><LockKeyhole size={12}/> Private conversation</span>
    </div>
    <section className="card flex min-h-[72vh] flex-1 flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-white/[.07] p-4 sm:p-5">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#e8b9d3] to-[#a69ae7] text-lg font-bold text-[#291b30]">{companionName.slice(0,1).toUpperCase()}</div>
        <div className="min-w-0"><h1 className="display truncate text-lg font-bold">{companionName}</h1><p className="mt-0.5 text-[10px] text-[#8f899a]">Fictional AI companion · Conversation history</p></div>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/workspace/conversations" className="hidden text-[10px] text-[#bba8cb] hover:text-white sm:inline">History</Link>
          <Link href={`/workspace/companions/${companionId}/chat?new=1`} className="rounded-full border border-white/[.08] px-3 py-2 text-[10px] text-[#cdb4df] hover:bg-white/[.05]">New chat</Link>
        </div>
      </header>
      <div className="panel-scroll flex-1 space-y-4 p-4 sm:p-6" aria-live="polite">
        {messages.length === 0 && <div className="mx-auto flex min-h-[38vh] max-w-sm flex-col items-center justify-center text-center">
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-white/[.04] text-[#d6b0d5]"><Sparkles size={22}/></div>
          <h2 className="display text-xl font-bold">A new conversation</h2>
          <p className="mt-2 text-xs leading-6 text-[#918a9c]">Say hello to {companionName}. Your messages will be kept in your private Kindred account.</p>
        </div>}
        {messages.map(message => <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[76%] ${message.role === "user" ? "rounded-br-md bg-[#8e78a9]/25 text-[#f0eaf5]" : "rounded-bl-md border border-white/[.07] bg-white/[.045] text-[#ded9e5]"}`}>
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
            <p className="mt-2 text-right text-[9px] text-white/40">{new Date(message.created_at).toLocaleString()}</p>
          </div>
        </div>)}
        <div ref={bottomRef}/>
      </div>
      <footer className="border-t border-white/[.07] p-4 sm:p-5">
        {notice && <p className="mb-3 text-[10px] leading-5 text-[#a99eb2]">{notice}</p>}
        {error && <p role="alert" className="mb-3 rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-2 text-xs text-red-200">{error}</p>}
        <form onSubmit={sendMessage} className="flex items-end gap-2 rounded-2xl border border-white/[.1] bg-[#100e16] p-2">
          <textarea value={draft} onChange={event => setDraft(event.target.value)} rows={1} maxLength={4000} placeholder={`Write a message to ${companionName}...`} className="max-h-32 min-h-10 min-w-0 flex-1 resize-y bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-[#696375]" />
          <button disabled={!draft.trim() || sending} aria-label="Save message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#e9b4d0] to-[#b6a6ef] text-[#24172b] disabled:cursor-not-allowed disabled:opacity-40"><Send size={16}/></button>
        </form>
        <p className="mt-3 text-center text-[10px] text-[#716b7c]">Kindred is an AI product, not a human. You control your conversations and data.</p>
      </footer>
    </section>
  </main>;
}
