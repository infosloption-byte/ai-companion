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
