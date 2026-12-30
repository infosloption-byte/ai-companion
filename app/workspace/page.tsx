import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";

export default async function WorkspacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-5 py-16">
      <div className="card p-8 sm:p-10">
        <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">Your private space</p>
        <h1 className="display mt-3 text-3xl font-bold">Welcome to Kindred.</h1>
        <p className="mt-3 text-sm leading-6 text-[#9791a2]">You are signed in as <span className="text-white">{user.email}</span>. Your account session is protected by Supabase authentication.</p>
        <p className="mt-6 text-xs leading-6 text-[#8e879a]">The next implementation step connects this authenticated workspace to your saved companion, conversations and memories. Until then, the product preview remains separate from persistent personal data.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary">Explore Kindred preview</Link>
          <form action={signOut}><button className="btn-quiet" type="submit">Sign out</button></form>
        </div>
      </div>
    </main>
  );
}
