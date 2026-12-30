import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitSafetyReport } from "./actions";

type Props = { searchParams: Promise<{ error?: string; submitted?: string }> };

export default async function SafetyReportPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <main className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 lg:py-10">
    <div className="mb-6"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">SAFETY & SUPPORT</p><h1 className="display mt-2 text-3xl font-bold">Report a concern</h1><p className="mt-2 text-sm leading-6 text-[#9791a2]">Tell us about a safety, privacy or account concern. Please avoid including passwords, payment details or other secrets.</p></div>
    <section className="card p-6 sm:p-8">
      {params.submitted && <p role="status" className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Your report has been submitted.</p>}
      {params.error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">We couldn&apos;t submit your report. Please try again.</p>}
      <form action={submitSafetyReport} className="space-y-4">
        <div><label htmlFor="category" className="mb-2 block text-xs font-medium">What is this about?</label><select id="category" name="category" className="field"><option value="unsafe_response">Unsafe or inappropriate AI response</option><option value="privacy">Privacy or personal data</option><option value="harassment">Harassment or harmful behaviour</option><option value="account_security">Account security</option><option value="other">Something else</option></select></div>
        <div><label htmlFor="details" className="mb-2 block text-xs font-medium">Details (optional)</label><textarea id="details" name="details" rows={6} maxLength={2000} className="field resize-y" placeholder="Describe what happened and include any context that may help us review it."/></div>
        <button className="btn-primary w-full text-xs">Submit report</button>
      </form>
      <p className="mt-5 border-t border-white/[.06] pt-4 text-[10px] leading-5 text-[#777182]">Reports are stored privately under your account. This form does not provide emergency assistance. If someone is in immediate danger, contact local emergency services.</p>
    </section>
  </main>;
}
