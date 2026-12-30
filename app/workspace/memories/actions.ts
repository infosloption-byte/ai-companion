"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const categorySchema = z.enum(["about_user", "about_companion", "relationship", "preference"]);
const memorySchema = z.object({
  title: z.string().trim().min(1).max(100),
  content: z.string().trim().min(1).max(2000),
  category: categorySchema,
  companionId: z.string().uuid().optional().or(z.literal(""))
});

async function currentUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createMemory(formData: FormData) {
  const parsed = memorySchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
    category: formData.get("category"),
    companionId: formData.get("companion_id") || ""
  });
  if (!parsed.success) redirect("/workspace/memories?error=invalid");
  const { supabase, user } = await currentUser();
  const { title, content, category, companionId } = parsed.data;
  if (companionId) {
    const { data } = await supabase.from("companions").select("id").eq("id", companionId).eq("user_id", user.id).maybeSingle();
    if (!data) redirect("/workspace/memories?error=companion");
  }
  const { error } = await supabase.from("memories").insert({
    user_id: user.id, title, content, category, companion_id: companionId || null
  });
  if (error) redirect("/workspace/memories?error=save");
  redirect("/workspace/memories?saved=1");
}

export async function updateMemory(formData: FormData) {
  const id = String(formData.get("id") || "");
  const parsed = memorySchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
    category: formData.get("category"),
    companionId: formData.get("companion_id") || ""
  });
  if (!z.string().uuid().safeParse(id).success || !parsed.success) redirect("/workspace/memories?error=invalid");
  const { supabase, user } = await currentUser();
  const { title, content, category, companionId } = parsed.data;
  if (companionId) {
    const { data } = await supabase.from("companions").select("id").eq("id", companionId).eq("user_id", user.id).maybeSingle();
    if (!data) redirect("/workspace/memories?error=companion");
  }
  const { error } = await supabase.from("memories").update({
    title, content, category, companion_id: companionId || null, updated_at: new Date().toISOString()
  }).eq("id", id).eq("user_id", user.id);
  if (error) redirect("/workspace/memories?error=save");
  redirect("/workspace/memories?saved=1");
}

export async function deleteMemory(formData: FormData) {
  const id = String(formData.get("id") || "");
  if (!z.string().uuid().safeParse(id).success) redirect("/workspace/memories?error=invalid");
  const { supabase, user } = await currentUser();
  const { error } = await supabase.from("memories").delete().eq("id", id).eq("user_id", user.id);
  if (error) redirect("/workspace/memories?error=delete");
  redirect("/workspace/memories?deleted=1");
}

export async function setMemoryPreference(formData: FormData) {
  const enabled = formData.get("enabled") === "true";
  const { supabase, user } = await currentUser();
  const { error } = await supabase.from("profiles").update({
    memory_enabled: enabled, updated_at: new Date().toISOString()
  }).eq("id", user.id);
  if (error) redirect("/workspace/memories?error=preference");
  redirect("/workspace/memories");
}
