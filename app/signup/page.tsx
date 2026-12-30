import Link from "next/link";
import { signUp } from "@/app/auth/actions";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function SignupPage({ searchParams }: Props) {
  const params = await searchParams;
  const errors: Record<string, string> = {
    age: "You must confirm that you are at least 18 to create an account.",
    password: "Choose a password with at least 12 characters.",
    signup: "We could not create your account. Check the details and try again."
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="card w-full max-w-[460px] p-7 sm:p-9">
        <Link href="/" className="display text-2xl font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></Link>
        <p className="mt-8 text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">A space of your own</p>
        <h1 className="display mt-2 text-3xl font-bold">Begin with a hello.</h1>
        <p className="mt-2 text-sm leading-6 text-[#9791a2]">Create your private account. You can shape your companion after signing in.</p>
        {params.error && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{errors[params.error] || "Something went wrong."}</p>}
        <form action={signUp} className="mt-7 space-y-4">
          <label className="block text-xs font-medium text-[#c5bfce]">Email address
            <input required type="email" name="email" autoComplete="email" className="field mt-2" placeholder="you@example.com" />
          </label>
          <label className="block text-xs font-medium text-[#c5bfce]">Create password
            <input required minLength={12} type="password" name="password" autoComplete="new-password" className="field mt-2" placeholder="At least 12 characters" />
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-white/[.08] bg-white/[.025] p-4 text-xs leading-5 text-[#b7b0c0]">
            <input required type="checkbox" name="age_confirmed" className="mt-1 accent-[#c7a7d8]" />
            <span>I confirm that I am at least 18 years old and agree to use an AI companion service intended for adults.</span>
          </label>
          <button className="btn-primary w-full" type="submit">Create my account</button>
        </form>
        <p className="mt-6 text-center text-xs text-[#918a9c]">Already have an account? <Link className="font-semibold text-[#e5b8d2]" href="/login">Sign in</Link></p>
        <p className="mt-7 text-center text-[10px] leading-5 text-[#716b7b]">We do not ask for your date of birth. Kindred is an AI product and never represents your companion as a real person.</p>
      </section>
    </main>
  );
}
