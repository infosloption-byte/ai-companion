"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function updateProfile(formData: FormData) {
  const displayName = String(formData.get("display_name") || "").trim();
  if (displayName.length > 60) redirect("/workspace/settings?error=profile");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update({
    display_name: displayName || null,
    updated_at: new Date().toISOString()
  }).eq("id", user.id);
  if (error) redirect("/workspace/settings?error=profile");
  revalidatePath("/workspace");
  revalidatePath("/workspace/settings");
  redirect("/workspace/settings?saved=profile");
}

export async function updatePassword(formData: FormData) {
  const parsed = z.object({
    password: z.string().min(12).max(128),
    confirm: z.string().min(12).max(128)
  }).safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm")
  });
  if (!parsed.success) redirect("/workspace/settings?error=password");
  if (parsed.data.password !== parsed.data.confirm) redirect("/workspace/settings?error=mismatch");
  const { supabase } = await requireUser();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) redirect("/workspace/settings?error=password");
  redirect("/workspace/settings?saved=password");
}

export async function updateEmail(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const parsed = z.string().email().max(254).safeParse(email);
  if (!parsed.success) redirect("/workspace/settings?error=email");

  const { supabase, user } = await requireUser();
  if (email === (user.email || "").toLowerCase()) redirect("/workspace/settings?error=email-same");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) redirect("/workspace/settings?error=email");

  const callbackUrl = new URL("/auth/callback", siteUrl);
  callbackUrl.searchParams.set("next", "/workspace/settings?email=confirmed");
  const { error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: callbackUrl.toString() }
  );
  if (error) redirect("/workspace/settings?error=email");
  redirect("/workspace/settings?email=sent");
}

export async function signOutOtherSessions() {
  const { supabase } = await requireUser();
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) redirect("/workspace/settings?error=sessions");
  redirect("/workspace/settings?saved=sessions");
}

export async function updateMemorySetting(formData: FormData) {
  const enabled = formData.get("enabled") === "true";
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update({
    memory_enabled: enabled,
    updated_at: new Date().toISOString()
  }).eq("id", user.id);
  if (error) redirect("/workspace/settings?error=privacy");
  revalidatePath("/workspace/memories");
  redirect("/workspace/settings?saved=privacy");
}
