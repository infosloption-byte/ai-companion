import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowUpRight, Brain, MessageCircle, Plus, ShieldCheck, Sparkles, Users } from "lucide-react";

function greetingName(email: string) {
  const part = email.split("@")[0] || "there";
  return part.replace(/[._-]+/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

export default async function WorkspacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [
    { data: companions, error: companionsError },
    { count: conversationCount },
    { count: memoryCount },
    { data: profile }
  ] = await Promise.all([
    supabase.from("companions").select("id,name,personality,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("conversations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("memories").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("profiles").select("memory_enabled").eq("id", user.id).maybeSingle()
  ]);

  const displayName = greetingName(user.email || "there");
  const emailConfirmed = Boolean(user.email_confirmed_at);
  const shortcuts = [
    { href: "/workspace/conversations", label: "Conversations", detail: "Pick up where you left off", count: conversationCount ?? 0, icon: MessageCircle },
    { href: "/workspace/memories", label: "Your memories", detail: "Manage what Kindred remembers", count: memoryCount ?? 0, icon: Brain },
    { href: "/workspace/safety/report", label: "Safety & support", detail: "Privacy, safety and account help", icon: ShieldCheck }
  ];

  return <main className="mx-auto w-full max-w-[1400px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <section className="relative overflow-hidden rounded-[28px] border border-white/[.08] bg-[radial-gradient(ellipse_at_top_right,rgba(190,145,211,.18),transparent_48%),linear-gradient(120deg,rgba(37,29,48,.96),rgba(20,17,29,.98))] p-6 sm:p-8 lg:p-10">
      <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-[#c59ad9]/[.08] blur-3xl"/>
      <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d7b5dc]/20 bg-[#d7b5dc]/[.07] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#dfc4e4]"><Sparkles size={12}/> Your private space</div>
          <h1 className="display mt-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[44px]">Welcome back, {displayName}.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#aaa2b4]">Your Kindred space is ready. Continue a conversation, spend time with a companion, or shape a new character.</p>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[.08] bg-black/10 px-3 py-2 text-[#c9c1d0]"><span className={emailConfirmed ? "h-1.5 w-1.5 rounded-full bg-[#8cc9a9]" : "h-1.5 w-1.5 rounded-full bg-[#e8c27e]"}/>{emailConfirmed ? "Email verified" : "Email confirmation pending"}</span>
            <span className="max-w-full truncate rounded-full border border-white/[.08] bg-black/10 px-3 py-2 text-[#aaa2b4]">{user.email}</span>
          </div>
        </div>
        <Link href="/workspace/companions/new" className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 self-start !px-5 !py-3 text-xs lg:self-auto"><Plus size={16}/> Create a companion</Link>
      </div>
    </section>

    <section className="mt-7 grid gap-3 sm:grid-cols-3">
      <div className="card flex items-center gap-4 p-5"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#d7b5dc]/10 text-[#d8b6df]"><Users size={19}/></div><div><p className="text-[10px] uppercase tracking-[.14em] text-[#81798e]">Your companions</p><p className="display mt-1 text-2xl font-bold tabular-nums">{companions?.length ?? 0}</p></div></div>
      <div className="card flex items-center gap-4 p-5"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#a9a0ed]/10 text-[#b9b0f2]"><MessageCircle size={19}/></div><div><p className="text-[10px] uppercase tracking-[.14em] text-[#81798e]">Conversations</p><p className="display mt-1 text-2xl font-bold tabular-nums">{conversationCount ?? 0}</p></div></div>
      <div className="card flex items-center gap-4 p-5"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e7b8d2]/10 text-[#e7b8d2]"><Brain size={19}/></div><div><p className="text-[10px] uppercase tracking-[.14em] text-[#81798e]">Saved memories</p><p className="display mt-1 text-2xl font-bold tabular-nums">{memoryCount ?? 0}</p></div></div>
    </section>

    <section id="companions" className="mt-10 scroll-mt-24">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">YOUR CHARACTERS</p><h2 className="display mt-2 text-2xl font-bold sm:text-3xl">Your companions</h2><p className="mt-1 text-xs text-[#918a9c]">Fictional AI companions saved privately to your account.</p></div>
        <Link href="/workspace/companions/new" className="btn-quiet inline-flex items-center gap-2 text-xs"><Plus size={14}/> Add companion</Link>
      </div>
      {companionsError && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-xs text-red-200">We couldn&apos;t load your companions. Please refresh the page.</p>}
      {!companionsError && !companions?.length && <div className="card flex flex-col items-center px-6 py-12 text-center"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#e8b9d3] to-[#a69ae7] text-[#291b30]"><Users size={23}/></div><h3 className="display mt-5 text-xl font-bold">A new chapter starts here.</h3><p className="mt-2 max-w-sm text-sm leading-6 text-[#918a9c]">Create your first companion and shape their personality, backstory and visual identity.</p><Link href="/workspace/companions/new" className="btn-primary mt-5 inline-flex items-center gap-2 text-xs"><Plus size={14}/> Create your first companion</Link></div>}
      {!!companions?.length && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{companions.map(companion => <article key={companion.id} className="card group flex min-h-[190px] flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#c8a7dc]/30"><Link href={`/workspace/companions/${companion.id}`} className="flex flex-1 items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#e8b9d3] to-[#a69ae7] text-lg font-bold text-[#291b30]">{companion.name.slice(0,1).toUpperCase()}</div><div className="min-w-0"><h3 className="display truncate text-lg font-bold">{companion.name}</h3><p className="mt-1 line-clamp-2 text-xs leading-5 text-[#9690a1]">{companion.personality}</p></div></Link><div className="mt-5 flex items-center justify-between border-t border-white/[.06] pt-4"><span className="text-[10px] text-[#746e80]">Created {new Date(companion.created_at).toLocaleDateString()}</span><Link href={`/workspace/companions/${companion.id}/chat`} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#dcb2d1] transition group-hover:text-white">Open chat <ArrowUpRight size={13}/></Link></div></article>)}</div>}
    </section>

    <section className="mt-11">
      <div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">QUICK ACCESS</p><h2 className="display mt-2 text-2xl font-bold">Your space, your controls</h2></div>
      <div className="grid gap-3 md:grid-cols-3">{shortcuts.map(item => { const Icon = item.icon; return <Link key={item.href} href={item.href} className="card group flex items-center gap-4 p-5 transition hover:border-[#c8a7dc]/30"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[.045] text-[#cdb4df]"><Icon size={18}/></div><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="text-sm font-semibold">{item.label}</h3>{"count" in item && <span className="rounded-full bg-white/[.06] px-2 py-0.5 text-[10px] text-[#bdb4c7]">{item.count}</span>}</div><p className="mt-1 text-[11px] text-[#8f899a]">{item.detail}</p></div><ArrowUpRight size={15} className="shrink-0 text-[#777183] transition group-hover:text-white"/></Link>; })}</div>
    </section>

    <footer className="mt-12 flex flex-col gap-2 border-t border-white/[.06] py-6 text-center text-[10px] text-[#6e6879] sm:flex-row sm:items-center sm:justify-between sm:text-left"><span>KINDRED · AI companion · 18+ · Your experience, your choice</span><span>{profile?.memory_enabled ? "Memory is enabled" : "Memory is paused"} · You stay in control</span></footer>
  </main>;
}
