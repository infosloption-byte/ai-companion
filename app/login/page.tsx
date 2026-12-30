import Link from "next/link";
import { signIn } from "@/app/auth/actions";

type Props = { searchParams: Promise<{ error?: string; message?: string; next?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const errors: Record<string, string> = {
    credentials: "That email and password combination could not be verified.",\n    unconfirmed: "Please confirm your email address using the link we sent you, then sign in again. If you cannot find the email, check your spam folder.",\n    auth: "We could not complete sign-in. Please try again in a moment.",
    missing: "Enter your email and password.",
    callback: "The sign-in link could not be verified. Please try again."
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="card w-full max-w-[440px] p-7 sm:p-9">
        <Link href="/" className="display text-2xl font-extrabold">kindred<span className="text-[#d6a9ce]">.</span></Link>
        <p className="mt-8 text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">Welcome back</p>
        <h1 className="display mt-2 text-3xl font-bold">Come on in.</h1>
        <p className="mt-2 text-sm leading-6 text-[#9791a2]">Sign in to continue to your private companion space.</p>

        {params.error && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{errors[params.error] || "Something went wrong. Please try again."}</p>}
        {params.message === "check-email" && <p role="status" className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Check your email for the confirmation link to finish creating your account.</p>}

        <form action={signIn} className="mt-7 space-y-4">
          <input type="hidden" name="next" value={params.next || "/workspace"} />
          <label className="block text-xs font-medium text-[#c5bfce]">Email address
            <input required type="email" name="email" autoComplete="email" className="field mt-2" placeholder="you@example.com" />
          </label>
          <label className="block text-xs font-medium text-[#c5bfce]">Password
            <input required type="password" name="password" autoComplete="current-password" className="field mt-2" placeholder="Your password" />
          </label>
          <button className="btn-primary w-full" type="submit">Sign in</button>
        </form>
        <p className="mt-6 text-center text-xs text-[#918a9c]">New to Kindred? <Link className="font-semibold text-[#e5b8d2]" href="/signup">Create an account</Link></p>
        <p className="mt-7 text-center text-[10px] leading-5 text-[#716b7b]">Kindred is an AI companion for adults aged 18 and over. Your companion is AI, not a human.</p>
      </section>
    </main>
  );
}
