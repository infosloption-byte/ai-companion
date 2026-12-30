import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {signOut} from "@/app/auth/actions";
export default async function WorkspacePage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:companions,error}=await supabase.from("companions").select("id,name,personality,created_at").eq("user_id",user.id).order("created_at",{ascending:false});
 return <main className="mx-auto min-h-screen max-w-5xl px-5 py-12">
  <header className="flex flex-wrap items-center justify-between gap-4"><Link href="/" className="display text-2xl font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></Link><form action={signOut}><button className="btn-quiet text-xs" type="submit">Sign out</button></form></header>
  <section className="mt-14"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">YOUR PRIVATE SPACE</p><h1 className="display mt-3 text-4xl font-bold">Welcome to Kindred.</h1><p className="mt-3 text-sm text-[#9791a2]">Signed in as <span className="text-white">{user.email}</span></p></section>
  <section className="mt-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="display text-2xl font-bold">Your companions</h2><p className="mt-1 text-xs text-[#8f899a]">Fictional AI companions saved privately to your account.</p></div><div className="flex flex-wrap gap-2"><Link href="/workspace/conversations" className="btn-quiet text-xs">Conversation history</Link><Link href="/workspace/memories" className="btn-quiet text-xs">Manage memories</Link><Link href="/workspace/companions/new" className="btn-primary text-xs">+ Create companion</Link></div></div>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-xs text-red-200">We couldn't load your companions. Please refresh the page.</p>}
  {!error&&companions?.length===0&&<div className="card mt-5 p-8 text-center"><div className="display text-xl font-bold">A new chapter starts here.</div><p className="mt-2 text-sm text-[#918a9c]">Create your first companion and begin shaping their personality.</p><Link href="/workspace/companions/new" className="btn-primary mt-5 inline-block text-xs">Create your first companion</Link></div>}
  <div className="mt-5 grid gap-4 sm:grid-cols-2">{companions?.map(c=><Link key={c.id} href={`/workspace/companions/${c.id}`} className="card block p-5 transition hover:border-[#c8a7dc]/30"><div className="flex items-center gap-4"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#e8b9d3] to-[#a69ae7] text-lg font-bold text-[#291b30]">{c.name.slice(0,1).toUpperCase()}</div><div><h3 className="display text-lg font-bold">{c.name}</h3><p className="mt-1 text-xs text-[#9690a1]">{c.personality}</p></div></div><p className="mt-5 text-[10px] text-[#6f697b]">Created {new Date(c.created_at).toLocaleDateString()}</p></Link>)}</div></section>
  <p className="mt-12 text-center text-[10px] text-[#6e6879]">KINDRED · AI companion · 18+ · Your experience, your choice</p>
 </main>;
}