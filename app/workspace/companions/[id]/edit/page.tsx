import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateCompanion } from "@/app/auth/actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };
const personalities = ["Warm & thoughtful","Playful & witty","Calm & supportive","Curious & adventurous","Creative & expressive","Quiet & reflective"];

export default async function EditCompanionPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: companion } = await supabase.from("companions")
    .select("id,name,personality,backstory,visual_description").eq("id",id).eq("user_id",user.id).maybeSingle();
  if (!companion) notFound();
  return <main className="mx-auto min-h-screen max-w-2xl px-5 py-10 sm:px-8">
    <Link href={`/workspace/companions/${id}`} className="text-xs text-[#cdb4df]">← Back to companion</Link>
    <section className="card mt-7 p-6 sm:p-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">COMPANION STUDIO</p>
      <h1 className="display mt-3 text-3xl font-bold">Edit {companion.name}</h1>
      <p className="mt-2 text-xs leading-5 text-[#918a9c]">Refine their fictional identity. Changes are saved to your private account.</p>
      {query.error && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">We couldn&apos;t save those changes. Please check the fields and try again.</p>}
      <form action={updateCompanion} className="mt-6 space-y-4">
        <input type="hidden" name="id" value={companion.id}/>
        <div><label htmlFor="name" className="mb-2 block text-xs font-medium">Name</label><input id="name" name="name" required maxLength={48} defaultValue={companion.name} className="field"/></div>
        <div><label htmlFor="personality" className="mb-2 block text-xs font-medium">Personality</label><select id="personality" name="personality" defaultValue={companion.personality} className="field">{personalities.map(value=><option key={value} value={value}>{value}</option>)}</select></div>
        <div><label htmlFor="backstory" className="mb-2 block text-xs font-medium">Backstory</label><textarea id="backstory" name="backstory" rows={5} maxLength={2000} defaultValue={companion.backstory} className="field resize-y"/></div>
        <div><label htmlFor="visual_description" className="mb-2 block text-xs font-medium">Visual identity</label><textarea id="visual_description" name="visual_description" rows={4} maxLength={1000} defaultValue={companion.visual_description} className="field resize-y"/></div>
        <button className="btn-primary w-full text-xs">Save companion</button>
      </form>
    </section>
  </main>;
}
