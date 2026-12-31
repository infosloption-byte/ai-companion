"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Compass, MessageCircle, Brain, ShieldCheck, Plus, Menu, X, LogOut, Users, PanelLeftClose, PanelLeftOpen, MoreHorizontal, UserRound, Settings } from "lucide-react";
import { signOut } from "@/app/auth/actions";

const items = [
  { href: "/workspace", label: "Home", icon: Compass, exact: true },
  { href: "/workspace#companions", label: "Your companions", icon: Users },
  { href: "/workspace/conversations", label: "Our conversations", icon: MessageCircle },
  { href: "/workspace/companions/new", label: "Create companion", icon: Users },
  { href: "/workspace/memories", label: "Memories", icon: Brain },
  { href: "/workspace/settings", label: "Settings", icon: Settings },
  { href: "/workspace/safety/report", label: "Safety & support", icon: ShieldCheck }
];

export default function WorkspaceShell({ children, email }: { children: React.ReactNode; email: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState("");
  useEffect(() => {
    const syncHash = () => setCurrentHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);
  const active = (href: string, exact?: boolean) => href.includes("#")
    ? pathname === href.split("#")[0] && currentHash === href.slice(href.indexOf("#"))
    : exact ? pathname === href && !(pathname === "/workspace" && currentHash === "#companions") : pathname === href || pathname.startsWith(href + "/");
  const title = items.find(item => active(item.href, item.exact))?.label || (pathname.includes("/chat") ? "A moment together" : pathname.includes("/companions/") ? "Your companion" : pathname.includes("/memories/") ? "Edit memory" : "Your space");
  const initials = (email.split("@")[0] || "Y").slice(0, 1).toUpperCase();

  const navigation = (mobile = false) => <nav aria-label="Workspace navigation" className="flex flex-col gap-1">{items.map(item => {
    const Icon = item.icon;
    const selected = active(item.href, item.exact);
    return <Link key={item.href} href={item.href} onClick={() => { if (mobile) setMobileOpen(false); setAccountOpen(false); }} aria-current={selected ? "page" : undefined} title={collapsed && !mobile ? item.label : undefined} className={`flex items-center rounded-xl py-3 text-[13px] transition ${collapsed && !mobile ? "justify-center px-2" : "gap-3 px-3"} ${selected ? "bg-white/[.09] text-white" : "text-[#aaa4b5] hover:bg-white/[.04] hover:text-white"}`}><Icon size={18}/>{(!collapsed || mobile) && <span className="min-w-0 flex-1">{item.label}</span>}{selected && (!collapsed || mobile) && <span className="h-1.5 w-1.5 rounded-full bg-[#e8b5d2]"/>}</Link>;
  })}</nav>;

  const accountMenu = (floating = false) => <div className={`z-[100] w-[240px] rounded-2xl border border-white/10 bg-[#201b29] p-2 shadow-[0_18px_60px_rgba(0,0,0,.65)] ${floating ? "fixed bottom-5 left-[88px]" : "absolute bottom-12 right-0"}`}>
    <div className="border-b border-white/[.07] px-3 py-2.5"><p className="text-xs font-semibold">Your account</p><p className="mt-1 truncate text-[10px] text-[#9991a3]">{email}</p></div>
    <Link onClick={() => setAccountOpen(false)} href="/workspace" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#d5cfdd] hover:bg-white/[.06]"><UserRound size={15}/> Account overview</Link>
    <Link onClick={() => setAccountOpen(false)} href="/workspace/settings" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#d5cfdd] hover:bg-white/[.06]"><Settings size={15}/> Settings</Link>
    <Link onClick={() => setAccountOpen(false)} href="/workspace/memories" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#d5cfdd] hover:bg-white/[.06]"><Brain size={15}/> Privacy & memories</Link>
    <Link onClick={() => setAccountOpen(false)} href="/workspace/safety/report" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#d5cfdd] hover:bg-white/[.06]"><ShieldCheck size={15}/> Safety & support</Link>
    <form action={signOut}><button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-[#e4b6c7] hover:bg-white/[.06]"><LogOut size={15}/> Sign out</button></form>
  </div>;

  return <div className="flex min-h-screen">
    <aside className={`sidebar panel-scroll sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/[.07] py-7 transition-[width] duration-200 md:flex ${collapsed ? "w-[76px] px-3" : "w-[220px] px-4 xl:w-[250px] xl:px-5"}`}>
      <div className={`mb-12 flex items-center ${collapsed ? "justify-center" : "px-2"}`}><Link href="/workspace" title="Kindred home" className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#f2bfd7] to-[#aa9af0] text-[#25172b]"><Heart size={19} fill="currentColor"/></span>{!collapsed && <span className="display text-[21px] font-extrabold tracking-tight">kindred<span className="text-[#d6a9ce]">.</span></span>}</Link></div>
      <div className={`mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#777183] ${collapsed ? "text-center" : "px-3"}`}>{collapsed ? "•••" : "Your space"}</div>
      {navigation()}
      <div className={`mt-auto rounded-2xl border border-white/[.07] bg-white/[.025] ${collapsed ? "p-2" : "p-4"}`}><div className={`mb-2 flex items-center gap-2 text-xs font-semibold ${collapsed ? "justify-center" : ""}`} title="Your privacy matters"><ShieldCheck size={16} className="shrink-0 text-[#b7a6f0]"/>{!collapsed && "Your privacy matters"}</div>{!collapsed && <><p className="text-[11px] leading-5 text-[#898395]">You’re always in control of what Kindred remembers. Review or clear memories anytime.</p><Link href="/workspace/memories" className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#dcb2d1]">Privacy controls <span aria-hidden="true">↗</span></Link></>}</div>
      <div className={`relative mt-5 flex items-center rounded-xl ${collapsed ? "justify-center" : "gap-3 px-2"}`}>
        <button type="button" onClick={() => setAccountOpen(v => !v)} aria-label="Open account menu" aria-expanded={accountOpen} title="Your account options" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#292337] text-sm transition hover:ring-2 hover:ring-[#d6a9ce]/50">{initials}</button>
        {!collapsed && <div className="min-w-0 flex-1"><div className="text-xs font-semibold">Your account</div><div className="max-w-[145px] truncate text-[10px] text-[#827c8d]" title={email}>{email}</div><button type="button" onClick={() => setAccountOpen(v => !v)} aria-label="More account options" aria-expanded={accountOpen} className="absolute right-0 top-0 rounded-lg p-2 text-[#827c8d] transition hover:bg-white/[.06] hover:text-white"><MoreHorizontal size={18}/></button></div>}
        {accountOpen && accountMenu(collapsed)}
      </div>
    </aside>
    <section className="min-w-0 flex-1">
      <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[.07] bg-[#0d0b13]/90 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
        <div className="flex min-w-0 items-center gap-3">
          <button className="rounded-lg p-2 text-[#c9c2d2] transition hover:bg-white/[.06] md:hidden" onClick={() => setMobileOpen(v => !v)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen}>{mobileOpen ? <X size={19}/> : <Menu size={19}/>}</button>
          <button className="hidden rounded-lg p-2 text-[#c9c2d2] transition hover:bg-white/[.06] hover:text-white md:inline-flex" onClick={() => { setCollapsed(v => !v); setAccountOpen(false); }} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}</button>
          <div className="truncate text-[12px] text-[#8e8899]">Your world <span className="px-2 text-[#514b5a]">/</span><span className="text-[#d8d2e0]">{title}</span></div>
        </div>
        <div className="flex items-center gap-3"><span className="hidden items-center gap-2 rounded-full border border-white/[.08] px-3 py-2 text-[10px] text-[#aaa4b5] lg:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#8cc9a9]"/> Private space</span><Link href="/workspace/companions/new" className="btn-primary flex items-center gap-2 !px-4 !py-2.5 text-xs"><Plus size={15}/><span className="hidden sm:inline">New companion</span><span className="sm:hidden">Create</span></Link></div>
      </header>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setMobileOpen(false)}><div className="panel-scroll h-full w-[min(86vw,320px)] border-r border-white/10 bg-[#14121b] p-5" onClick={e => e.stopPropagation()}><Link href="/workspace" onClick={() => setMobileOpen(false)} className="mb-9 flex items-center gap-3 px-2"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#f2bfd7] to-[#aa9af0] text-[#25172b]"><Heart size={19} fill="currentColor"/></span><span className="display text-[21px] font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></span></Link><div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#777183]">Your space</div>{navigation(true)}<div className="mt-8 rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="flex items-center gap-2 text-xs font-semibold"><ShieldCheck size={14} className="text-[#b7a6f0}"/> Your private space</div><p className="mt-2 break-all text-[11px] text-[#898395]">{email}</p><form action={signOut} className="mt-4"><button className="btn-quiet flex w-full items-center justify-center gap-2 text-xs"><LogOut size={14}/> Sign out</button></form></div></div></div>}
      <div className="min-h-[calc(100dvh-76px)]">{children}</div>
    </section>
  </div>;
}
