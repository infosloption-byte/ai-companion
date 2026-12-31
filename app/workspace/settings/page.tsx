import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateMemorySetting, updatePassword, updateProfile } from "./actions";

type Props = { searchParams: Promise<{ error?: string; saved?: string }> };

export default async function SettingsPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("display_name,memory_enabled,created_at").eq("id", user.id).maybeSingle();
  const errorText: Record<string, string> = {
    profile: "We couldn't save your profile details. Please try again.",
    password: "The password could not be updated. Use at least 12 characters and try again.",
    mismatch: "Your new passwords don't match.",
    privacy: "We couldn't update your privacy preference. Please try again."
  };
  const savedText: Record<string, string> = {
    profile: "Profile details updated.",
    password: "Your password has been updated.",
    privacy: "Your memory preference has been updated."
  };
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-10 sm:px-8">
    <section className="mt-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">YOUR ACCOUNT</p>
      <h1 className="display mt-3 text-4xl font-bold">Settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#9791a2]">Manage your profile, sign-in security and privacy preferences.</p>
    </section>
    {params.error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{errorText[params.error] || "Something went wrong. Please try again."}</p>}
    {params.saved && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">{savedText[params.saved] || "Your settings were saved."}</p>}

    <section className="card mt-8 p-5 sm:p-7">
      <div className="mb-5"><h2 className="display text-xl font-bold">Profile details</h2><p className="mt-1 text-xs text-[#918a9c]">Choose how Kindred addresses you.</p></div>
      <form action={updateProfile} className="max-w-xl space-y-4">
        <div><label htmlFor="display-name" className="mb-2 block text-xs font-medium">Display name</label><input id="display-name" name="display_name" defaultValue={profile?.display_name || ""} maxLength={60} className="field" placeholder="Your name"/></div>
        <div><label htmlFor="account-email" className="mb-2 block text-xs font-medium">Account email</label><input id="account-email" value={user.email || ""} readOnly className="field cursor-not-allowed opacity-60"/><p className="mt-2 text-[10px] text-[#817b8b]">Your email is used to sign in. Email changes are not available in this settings release.</p></div>
        <button className="btn-primary text-xs">Save profile</button>
      </form>
    </section>

    <section className="card mt-5 p-5 sm:p-7">
      <div className="mb-5"><h2 className="display text-xl font-bold">Password & security</h2><p className="mt-1 text-xs text-[#918a9c]">Use a unique password with at least 12 characters.</p></div>
      <form action={updatePassword} className="grid max-w-xl gap-4 sm:grid-cols-2">
        <div><label htmlFor="new-password" className="mb-2 block text-xs font-medium">New password</label><input id="new-password" name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className="field" placeholder="At least 12 characters"/></div>
        <div><label htmlFor="confirm-password" className="mb-2 block text-xs font-medium">Confirm new password</label><input id="confirm-password" name="confirm" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className="field" placeholder="Re-enter password"/></div>
        <div className="sm:col-span-2"><button className="btn-primary text-xs">Update password</button></div>
      </form>
    </section>

    <section className="card mt-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-xl"><h2 className="display text-xl font-bold">Memory & privacy</h2><p className="mt-2 text-xs leading-6 text-[#918a9c]">When enabled, Kindred can use the memories you have saved to provide relevant context. You can review and delete those memories at any time.</p><Link href="/workspace/memories" className="mt-3 inline-flex text-xs font-semibold text-[#dcb2d1] hover:text-white">Review saved memories ↗</Link></div>
        <form action={updateMemorySetting} className="flex shrink-0 items-center gap-3"><input type="hidden" name="enabled" value={profile?.memory_enabled ? "false" : "true"}/><span className="text-xs text-[#aaa4b5]">{profile?.memory_enabled ? "Enabled" : "Paused"}</span><button className="rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-[#e4d8e8] hover:bg-white/[.06]">{profile?.memory_enabled ? "Pause" : "Enable"}</button></form>
      </div>
    </section>

    <section className="mt-5 rounded-2xl border border-white/[.07] bg-white/[.025] p-5 sm:p-6">
      <h2 className="text-sm font-semibold">Account information</h2>
      <dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2"><div><dt className="text-[#817b8b]">Account email</dt><dd className="mt-1 break-all text-[#ded8e5]">{user.email}</dd></div><div><dt className="text-[#817b8b]">Member since</dt><dd className="mt-1 text-[#ded8e5]">{new Date(user.created_at).toLocaleDateString()}</dd></div><div><dt className="text-[#817b8b]">Email verification</dt><dd className="mt-1 text-[#ded8e5]">{user.email_confirmed_at ? "Verified" : "Not verified"}</dd></div></dl>
      <p className="mt-5 border-t border-white/[.07] pt-4 text-[11px] leading-5 text-[#817b8b]">Account deletion and downloadable data exports are not yet available. We will add these with a verified deletion and export workflow so private records and stored media are handled safely.</p>
    </section>
  </main>;
}
