import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createCompanion} from "@/app/auth/actions";
type Props={searchParams:Promise<{error?:string}>};
export default async function NewCompanionPage({searchParams}:Props){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");const params=await searchParams;
 const errors:Record<string,string>={name:"Enter a name between 1 and 48 characters.",length:"Please shorten the backstory or visual description.",save:"We couldn't save this companion. Please try again."};
 return <main className="mx-auto min-h-screen max-w-3xl px-5 py-12"><Link href="/workspace" className="text-xs text-[#cdb4df] hover:text-white">← Back to your space</Link><section className="card mt-6 p-7 sm:p-9"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">COMPANION STUDIO</p><h1 className="display mt-3 text-3xl font-bold">Create your companion.</h1><p className="mt-3 text-sm leading-6 text-[#9791a2]">Give your companion a name and a starting personality. You can refine their identity later.</p>
 {params.error&&<p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{errors[params.error]||"Something went wrong."}</p>}
 <form action={createCompanion} className="mt-7 space-y-5"><label className="block text-xs font-medium text-[#c5bfce]">Companion name<input required maxLength={48} name="name" className="field mt-2" placeholder="e.g. Avery"/></label>
 <label className="block text-xs font-medium text-[#c5bfce]">Personality<select name="personality" className="field mt-2"><option>Warm & thoughtful</option><option>Playful & witty</option><option>Calm & supportive</option><option>Curious & adventurous</option><option>Creative & romantic</option><option>Confident & direct</option></select></label>
 <label className="block text-xs font-medium text-[#c5bfce]">Backstory <span className="font-normal text-[#777182]">(optional)</span><textarea name="backstory" maxLength={2000} rows={4} className="field mt-2 resize-y" placeholder="A little about their fictional background, interests and the world they come from..."/></label>
 <label className="block text-xs font-medium text-[#c5bfce]">Visual identity <span className="font-normal text-[#777182]">(optional)</span><textarea name="visual_description" maxLength={1000} rows={3} className="field mt-2 resize-y" placeholder="Describe their appearance to help keep future generated images consistent..."/></label>
 <div className="rounded-xl border border-white/[.07] bg-white/[.025] p-4 text-xs leading-5 text-[#9992a3]">Your companion is a fictional AI character, not a real person. Their profile is private to your account.</div><button className="btn-primary w-full" type="submit">Create companion</button></form></section></main>;
}