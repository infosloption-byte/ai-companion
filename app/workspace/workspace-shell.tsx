"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Heart, Compass, MessageCircle, Brain, ShieldCheck, Plus, Menu, X, LogOut, Sparkles, Users } from "lucide-react";
import { signOut } from "@/app/auth/actions";

const items = [
  { href: "/workspace", label: "Overview", icon: Compass, exact: true },
  { href: "/workspace/companions/new", label: "Create companion", icon: Users },
  { href: "/workspace/conversations", label: "Our conversations", icon: MessageCircle },
  { href: "/workspace/memories", label: "Memories", icon: Brain },
  { href: "/workspace/safety/report", label: "Safety & support", icon: ShieldCheck }
];

export default function WorkspaceShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = (href: string, exact?: boolean) => exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
  const title = items.find(item => active(item.href, item.exact))?.label || (pathname.includes("/chat") ? "A moment together" : pathname.includes("/companions/new") ? "Create companion" : pathname.includes("/companions/") ? "Your companion" : pathname.includes("/memories/") ? "Edit memory" : "Your space");
  const initials = (email.split("@")[0] || "Y").slice(0, 1).toUpperCase();

  const navigation = (mobile = false) => <nav aria-label="Workspace navigation" className="flex flex-col gap-1">{items.map(item => {
    const Icon = item.icon;
    return <Link key={item.href} href={item.href} onClick={() => mobile && setMobileOpen(false)} aria-current={active(item.href, item.exact) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] transition ${active(item.href, item.exact) ? "bg-white/[.09] text-white" : "text-[#aaa4b5] hover:bg-white/[.04] hover:text-white"}`}><Icon size={17}/>{item.label}{active(item.href, item.exact) && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#e8b5d2]"/>}</Link>;
  })}</nav>;

  return <div className="flex min-h-screen">
    <aside className="sidebar panel-scroll hidden w-[220px] shrink-0 border-r border-white/[.07] px-4 py-7 md:flex md:flex-col xl:w-[250px] xl:px-5">
      <Link href="/workspace" className="mb-12 flex items-center gap-3 px-2"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#f2bfd7] to-[#aa9af0] text-[#25172b]"><Heart size={19} fill="currentColor"/></span><span className="display text-[21px] font-extrabold tracking-tight">kindred<span className="text-[#d6a9ce]">.</span></span></Link>
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#777183]">Your space</div>
      {navigation()}
      <Link href="/workspace#companions" className="mt-3 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-[#aaa4b5] transition hover:bg-white/[.04] hover:text-white"><Users size={17}/> Your companions</Link>
      <div className="mt-auto rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="mb-2 flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={15} className="text-[#b7a6f0]"/> Your privacy matters</div><p className="text-[11px] leading-5 text-[#898395]">You’re always in control of what Kindred remembers. Review or clear memories anytime.</p><Link href="/workspace/memories" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#dcb2d1]">Privacy controls <span aria-hidden="true">↗</span></Link></div>
      <div className="mt-5 flex items-center gap-3 px-2"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#292337] text-sm">{initials}</div><div className="min-w-0"><div className="text-xs font-semibold">Signed in</div><div className="max-w-[145px] truncate text-[10px] text-[#827c8d]" title={email}>{email}</div></div><form action={signOut} className="ml-auto"><button type="submit" aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-[#827c8d] transition hover:bg-white/[.06] hover:text-white"><LogOut size={16}/></button></form></div>
    </aside>
    <section className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[.07] bg-[#0d0b13]/90 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
        <div className="flex min-w-0 items-center gap-3"><button className="rounded-lg p-2 text-[#c9c2d2] hover:bg-white/[.06] md:hidden" onClick={() => setMobileOpen(v => !v)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen}>{mobileOpen ? <X size={19}/> : <Menu size={19}/>}</button><div className="truncate text-[12px] text-[#8e8899]">Your world <span className="px-2 text-[#514b5a]">/</span><span className="text-[#d8d2e0]">{title}</span></div></div>
        <div className="flex items-center gap-3"><span className="hidden items-center gap-2 rounded-full border border-white/[.08] px-3 py-2 text-[10px] text-[#aaa4b5] lg:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#8cc9a9]"/> Private space</span><Link href="/workspace/companions/new" className="btn-primary flex items-center gap-2 !px-4 !py-2.5 text-xs"><Plus size={15}/><span className="hidden sm:inline">New companion</span><span className="sm:hidden">Create</span></Link></div>
      </header>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setMobileOpen(false)}><div className="panel-scroll h-full w-[min(86vw,320px)] border-r border-white/10 bg-[#14121b] p-5" onClick={e => e.stopPropagation()}><Link href="/workspace" onClick={() => setMobileOpen(false)} className="mb-9 flex items-center gap-3 px-2"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#f2bfd7] to-[#aa9af0] text-[#25172b]"><Heart size={19} fill="currentColor"/></span><span className="display text-[21px] font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></span></Link><div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#777183]">Your space</div>{navigation(true)}<Link href="/workspace#companions" onClick={() => setMobileOpen(false)} className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-[#aaa4b5] hover:bg-white/[.04]"><Users size={17}/> Your companions</Link><div className="mt-8 rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="flex items-center gap-2 text-xs font-semibold"><Sparkles size={14} className="text-[#b7a6f0]"/> Your private space</div><p className="mt-2 break-all text-[11px] text-[#898395]">{email}</p><form action={signOut} className="mt-4"><button className="btn-quiet flex w-full items-center justify-center gap-2 text-xs"><LogOut size={14}/> Sign out</button></form></div></div></div>}
      <div className="min-h-[calc(100dvh-76px)]">{children}</div>
    </section>
  </div>;
}
