import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ConversationHistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: conversations }, { data: companions }] = await Promise.all([
    supabase.from("conversations").select("id,companion_id,title,updated_at")
      .eq("user_id", user.id).order("updated_at", { ascending: false }).limit(100),
    supabase.from("companions").select("id,name").eq("user_id", user.id)
  ]);
  const names = new Map((companions || []).map(item => [item.id, item.name]));
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-10 sm:px-8">
    <header className="flex items-center justify-between"><Link href="/workspace" className="display text-xl font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></Link><Link href="/workspace" className="text-xs text-[#cdb4df]">← Workspace</Link></header>
    <section className="mt-12"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">YOUR PRIVATE SPACE</p><h1 className="display mt-3 text-4xl font-bold">Conversation history</h1><p className="mt-3 text-sm text-[#9791a2]">Return to a previous conversation whenever you like.</p></section>
    {!conversations?.length ? <div className="card mt-8 p-8 text-center"><h2 className="display text-xl font-bold">No conversations yet</h2><p className="mt-2 text-xs text-[#918a9c]">Open a companion profile to start your first conversation.</p><Link href="/workspace" className="btn-primary mt-5 inline-block text-xs">View companions</Link></div> :
      <div className="mt-8 space-y-3">{conversations.map(item=><Link key={item.id} href={`/workspace/companions/${item.companion_id}/chat?conversation=${item.id}`} className="card flex items-center justify-between gap-4 p-5 transition hover:border-[#c8a7dc]/30"><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-[.14em] text-[#c3a8d6]">{names.get(item.companion_id) || "Companion"}</p><h2 className="mt-2 truncate text-sm font-semibold">{item.title}</h2><p className="mt-2 text-[10px] text-[#817a8d]">{new Date(item.updated_at).toLocaleString()}</p></div><span className="shrink-0 text-xs text-[#cdb4df]">Open →</span></Link>)}</div>}
  </main>;
}
