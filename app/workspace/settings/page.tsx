import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOutOtherSessions, updateEmail, updateMemorySetting, updatePassword, updateProfile } from "./actions";

type Props = { searchParams: Promise<{ error?: string; saved?: string; email?: string }> };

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
    privacy: "We couldn't update your privacy preference. Please try again.",
    email: "We couldn't start the email change. Check the address and try again.",
    "email-same": "That is already your account email.",
    sessions: "We couldn't revoke the other sessions. Please try again."
  };
  const savedText: Record<string, string> = {
    profile: "Profile details updated.",
    password: "Your password has been updated.",
    privacy: "Your memory preference has been updated.",
    sessions: "All other active sessions have been signed out."
  };
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-10 sm:px-8">
    <section className="mt-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">YOUR ACCOUNT</p>
      <h1 className="display mt-3 text-4xl font-bold">Settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#9791a2]">Manage your profile, sign-in security and privacy preferences.</p>
    </section>
    {params.error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{errorText[params.error] || "Something went wrong. Please try again."}</p>}
    {params.saved && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">{savedText[params.saved] || "Your settings were saved."}</p>}
    {params.email === "sent" && <p role="status" className="mt-6 rounded-xl border border-[#c5a6dc]/20 bg-[#c5a6dc]/10 p-3 text-xs text-[#e5c9ee]">A confirmation link has been sent. Confirm the new address using the email from Kindred before the account email changes.</p>}
    {params.email === "confirmed" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Your new email address has been confirmed.</p>}

    <section className="card mt-8 p-5 sm:p-7">
      <div className="mb-5"><h2 className="display text-xl font-bold">Profile details</h2><p className="mt-1 text-xs text-[#918a9c]">Choose how Kindred addresses you.</p></div>
      <form action={updateProfile} className="max-w-xl space-y-4">
        <div><label htmlFor="display-name" className="mb-2 block text-xs font-medium">Display name</label><input id="display-name" name="display_name" defaultValue={profile?.display_name || ""} maxLength={60} className="field" placeholder="Your name"/></div>
        <div><label htmlFor="account-email" className="mb-2 block text-xs font-medium">Account email</label><input id="account-email" value={user.email || ""} readOnly className="field cursor-not-allowed opacity-60"/><p className="mt-2 text-[10px] text-[#817b8b]">Your email is used to sign in. To change it, use the verified confirmation flow below.</p></div>
        <button className="btn-primary text-xs">Save profile</button>
      </form>
    </section>

    <section className="card mt-5 p-5 sm:p-7">
      <div className="mb-5"><h2 className="display text-xl font-bold">Change email address</h2><p className="mt-1 text-xs leading-5 text-[#918a9c]">We’ll send a confirmation link before your sign-in email is changed. Your current address stays active until confirmation is completed.</p></div>
      <form action={updateEmail} className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1"><label htmlFor="new-email" className="mb-2 block text-xs font-medium">New email address</label><input id="new-email" name="email" type="email" required maxLength={254} autoComplete="email" className="field" placeholder="you@example.com"/></div>
        <button className="btn-primary shrink-0 text-xs">Send confirmation</button>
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
      <div className="mb-4"><h2 className="display text-xl font-bold">Active sessions</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-[#918a9c]">This browser is your current session. You can sign out of every other device and browser while keeping this session active. For security, this page does not expose session tokens or device secrets.</p></div>
      <form action={signOutOtherSessions}><button className="rounded-xl border border-[#d6a9ce]/25 px-4 py-2.5 text-xs font-semibold text-[#e7c8df] transition hover:bg-[#d6a9ce]/10">Sign out of other sessions</button></form>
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
      <div className="mt-5 border-t border-white/[.07] pt-4">
        <h3 className="text-xs font-semibold text-[#ded8e5]">Download your data</h3>
        <p className="mt-2 max-w-2xl text-[11px] leading-5 text-[#817b8b]">Download a private JSON copy of your profile, companions, conversations, messages, memories, image records and safety reports. Private media files themselves are not embedded in this export.</p>
        <Link href="/api/account/export" className="btn-quiet mt-3 inline-flex items-center gap-2 text-xs">Download account data <span aria-hidden="true">↓</span></Link>
      </div>
      <p className="mt-5 border-t border-white/[.07] pt-4 text-[11px] leading-5 text-[#817b8b]">Account deletion is not yet available. It will be added with a verified deletion workflow that safely removes private records and stored media.</p>
    </section>
  </main>;
}
