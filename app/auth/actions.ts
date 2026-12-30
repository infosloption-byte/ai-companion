"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
function safeNext(value: FormDataEntryValue | null) { const path = typeof value === "string" ? value : "/workspace"; return path.startsWith("/") && !path.startsWith("//") ? path : "/workspace"; }
export async function signIn(formData: FormData) {
 const email=String(formData.get("email")||"").trim(), password=String(formData.get("password")||""), next=safeNext(formData.get("next"));
 if(!email||!password) redirect("/login?error=missing");
 const supabase=await createClient(); const {error}=await supabase.auth.signInWithPassword({email,password});
 if(error) redirect("/login?error=credentials"); redirect(next);
}
export async function signUp(formData: FormData) {
 const email=String(formData.get("email")||"").trim(), password=String(formData.get("password")||""), ageConfirmed=formData.get("age_confirmed")==="on";
 if(!ageConfirmed) redirect("/signup?error=age"); if(password.length<12) redirect("/signup?error=password");
 const supabase=await createClient();
 const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:`${process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000"}/auth/callback?next=/workspace`,data:{age_confirmed:true}}});
 if(error) redirect("/signup?error=signup"); redirect("/login?message=check-email");
}
export async function signOut(){const supabase=await createClient();await supabase.auth.signOut();redirect("/login");}
export async function createCompanion(formData:FormData){
 const name=String(formData.get("name")||"").trim(), personality=String(formData.get("personality")||"Warm & thoughtful").trim(), backstory=String(formData.get("backstory")||"").trim(), visualDescription=String(formData.get("visual_description")||"").trim();
 if(name.length<1||name.length>48) redirect("/workspace/companions/new?error=name");
 if(backstory.length>2000||visualDescription.length>1000) redirect("/workspace/companions/new?error=length");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data,error}=await supabase.from("companions").insert({user_id:user.id,name,personality,backstory,visual_description:visualDescription}).select("id").single();
 if(error||!data)redirect("/workspace/companions/new?error=save");redirect(`/workspace/companions/${data.id}`);
}