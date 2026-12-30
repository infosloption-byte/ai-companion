import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateMemory } from "../../actions";

type Props = { params: Promise<{ id: string }> };
const categories = [["about_user","About me"],["about_companion","About companion"],["relationship","Our relationship"],["preference","Preferences"]];

export default async function EditMemoryPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: memory }, { data: companions }] = await Promise.all([
    supabase.from("memories").select("id,title,content,category,companion_id").eq("id",id).eq("user_id",user.id).maybeSingle(),
    supabase.from("companions").select("id,name").eq("user_id",user.id).order("name")
  ]);
  if (!memory) notFound();
  return <main className="mx-auto min-h-screen max-w-2xl px-5 py-10 sm:px-8"><Link href="/workspace/memories" className="text-xs text-[#cdb4df]">← Back to memories</Link><section className="card mt-7 p-6 sm:p-8"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">MEMORY CONTROLS</p><h1 className="display mt-3 text-3xl font-bold">Edit memory</h1><form action={updateMemory} className="mt-6 space-y-4"><input type="hidden" name="id" value={memory.id}/><div><label className="mb-2 block text-xs font-medium" htmlFor="title">Title</label><input id="title" name="title" required maxLength={100} defaultValue={memory.title} className="field"/></div><div><label className="mb-2 block text-xs font-medium" htmlFor="content">Memory</label><textarea id="content" name="content" required maxLength={2000} rows={6} defaultValue={memory.content} className="field resize-y"/></div><div><label className="mb-2 block text-xs font-medium" htmlFor="category">Category</label><select id="category" name="category" defaultValue={memory.category} className="field">{categories.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div><div><label className="mb-2 block text-xs font-medium" htmlFor="companion_id">Related companion</label><select id="companion_id" name="companion_id" defaultValue={memory.companion_id || ""} className="field"><option value="">General memory</option>{(companions||[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div><button className="btn-primary w-full text-xs">Save changes</button></form></section></main>;
}
