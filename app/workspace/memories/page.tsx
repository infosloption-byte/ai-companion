import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createMemory, deleteMemory, setMemoryPreference } from "./actions";

type Props = { searchParams: Promise<{ error?: string; saved?: string; deleted?: string }> };

const categories = [
  ["about_user", "About me"], ["about_companion", "About companion"],
  ["relationship", "Our relationship"], ["preference", "Preferences"]
];

export default async function MemoriesPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: memories }, { data: companions }, { data: profile }] = await Promise.all([
    supabase.from("memories").select("id,title,content,category,created_at,companion_id").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("companions").select("id,name").eq("user_id", user.id).order("name"),
    supabase.from("profiles").select("memory_enabled").eq("id", user.id).maybeSingle()
  ]);
  const names = new Map((companions || []).map(c => [c.id, c.name]));
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-10 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4"><Link href="/workspace" className="display text-xl font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></Link><Link href="/workspace" className="text-xs text-[#cdb4df]">← Workspace</Link></header>
    <section className="mt-12"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">YOUR CONTROL, ALWAYS</p><h1 className="display mt-3 text-4xl font-bold">Your memories</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#9791a2]">Keep only the details you want Kindred to remember. These are user-managed notes; nothing is automatically added in this version.</p></section>
    {params.error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">We couldn&apos;t complete that action. Check the details and try again.</p>}
    {params.saved && <p className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Memory saved.</p>}
    {params.deleted && <p className="mt-6 rounded-xl border border-white/10 bg-white/[.04] p-3 text-xs text-[#cfc8d8]">Memory deleted.</p>}
    <div className="mt-8 grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
      <section className="card h-fit p-5 sm:p-6"><h2 className="display text-xl font-bold">Add a memory</h2><p className="mt-2 text-xs leading-5 text-[#8e8799]">Write a detail you explicitly want to keep.</p>
        <form action={createMemory} className="mt-5 space-y-4">
          <div><label htmlFor="memory-title" className="mb-2 block text-xs font-medium">Title</label><input id="memory-title" name="title" required maxLength={100} className="field" placeholder="e.g. I love quiet mornings"/></div>
          <div><label htmlFor="memory-content" className="mb-2 block text-xs font-medium">Memory</label><textarea id="memory-content" name="content" required maxLength={2000} rows={5} className="field resize-y" placeholder="Add the detail you want to remember..."/></div>
          <div><label htmlFor="memory-category" className="mb-2 block text-xs font-medium">Category</label><select id="memory-category" name="category" className="field">{categories.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>
          <div><label htmlFor="memory-companion" className="mb-2 block text-xs font-medium">Related companion (optional)</label><select id="memory-companion" name="companion_id" className="field"><option value="">General memory</option>{(companions||[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <button className="btn-primary w-full text-xs">Save memory</button>
        </form>
      </section>
      <section><div className="mb-4 flex items-center justify-between"><div><h2 className="display text-xl font-bold">Saved memories</h2><p className="mt-1 text-xs text-[#8e8799]">{memories?.length || 0} saved</p></div><form action={setMemoryPreference}><input type="hidden" name="enabled" value={profile?.memory_enabled ? "false" : "true"}/><button className="rounded-full border border-white/[.08] px-3 py-1.5 text-[10px] text-[#c7b5d7] hover:bg-white/[.05]">{profile?.memory_enabled ? "Pause memory" : "Enable memory"}</button></form></div>
        {!memories?.length ? <div className="card p-8 text-center"><div className="display text-lg font-bold">Nothing saved yet</div><p className="mt-2 text-xs text-[#8f899a]">Add your first memory when you&apos;re ready. You can edit or delete it later.</p></div> :
          <div className="space-y-3">{memories.map(memory=><article key={memory.id} className="card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="text-[9px] font-bold uppercase tracking-[.16em] text-[#c6a8d7]">{categories.find(([value])=>value===memory.category)?.[1] || memory.category}</span><h3 className="mt-2 text-sm font-semibold">{memory.title}</h3><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-[#a49dad]">{memory.content}</p><p className="mt-3 text-[10px] text-[#746e7e]">{memory.companion_id ? `For ${names.get(memory.companion_id) || "a companion"}` : "General memory"} · {new Date(memory.created_at).toLocaleDateString()}</p></div><div className="flex shrink-0 items-center gap-3"><Link href={`/workspace/memories/${memory.id}/edit`} className="text-xs text-[#d8b4d7] hover:text-white">Edit</Link><form action={deleteMemory}><input type="hidden" name="id" value={memory.id}/><button className="text-xs text-[#c18d9d] hover:text-white">Delete</button></form></div></div></article>)}</div>}
      </section>
    </div>
    <p className="mt-12 text-center text-[10px] text-[#6e6879]">You can review, edit or delete saved memories at any time.</p>
  </main>;
}
