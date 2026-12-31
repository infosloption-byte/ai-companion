"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 8 * 1024 * 1024;

function isAllowedImage(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (mime === "image/webp") return bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  return false;
}

export async function uploadCompanionImage(formData: FormData) {
  const companionId = String(formData.get("companion_id") || "");
  const file = formData.get("image");
  if (!companionId || !(file instanceof File) || file.size === 0) redirect(`/workspace/companions/${companionId}/studio?error=type`);
  if (file.size > MAX_BYTES) redirect(`/workspace/companions/${companionId}/studio?error=size`);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: companion } = await supabase.from("companions").select("id").eq("id", companionId).eq("user_id", user.id).maybeSingle();
  if (!companion) redirect("/workspace");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isAllowedImage(bytes, file.type)) redirect(`/workspace/companions/${companionId}/studio?error=type`);
  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
  const path = `${user.id}/${companionId}/${randomUUID()}.${ext}`;
  const { error: uploadError } = await supabase.storage.from("companion-media").upload(path, bytes, { contentType: file.type, cacheControl: "3600", upsert: false });
  if (uploadError) redirect(`/workspace/companions/${companionId}/studio?error=upload`);
  const { error: recordError } = await supabase.from("generated_images").insert({
    user_id: user.id,
    companion_id: companionId,
    prompt: "Uploaded companion image",
    storage_path: path,
    status: "ready"
  });
  if (recordError) {
    await supabase.storage.from("companion-media").remove([path]);
    redirect(`/workspace/companions/${companionId}/studio?error=upload`);
  }
  const { data: existing } = await supabase.from("companions").select("avatar_path").eq("id", companionId).eq("user_id", user.id).maybeSingle();
  if (!existing?.avatar_path) {
    await supabase.from("companions").update({ avatar_path: path }).eq("id", companionId).eq("user_id", user.id);
  }
  redirect(`/workspace/companions/${companionId}/studio?status=uploaded`);
}

export async function setCompanionAvatar(formData: FormData) {
  const companionId = String(formData.get("companion_id") || "");
  const imageId = String(formData.get("image_id") || "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: image } = await supabase.from("generated_images").select("storage_path").eq("id", imageId).eq("companion_id", companionId).eq("user_id", user.id).eq("status", "ready").maybeSingle();
  if (!image?.storage_path || !image.storage_path.startsWith(`${user.id}/${companionId}/`)) redirect(`/workspace/companions/${companionId}/studio?error=action`);
  const { error } = await supabase.from("companions").update({ avatar_path: image.storage_path }).eq("id", companionId).eq("user_id", user.id);
  if (error) redirect(`/workspace/companions/${companionId}/studio?error=action`);
  redirect(`/workspace/companions/${companionId}/studio?status=avatar`);
}

export async function deleteCompanionImage(formData: FormData) {
  const companionId = String(formData.get("companion_id") || "");
  const imageId = String(formData.get("image_id") || "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: image } = await supabase.from("generated_images").select("storage_path").eq("id", imageId).eq("companion_id", companionId).eq("user_id", user.id).maybeSingle();
  if (!image?.storage_path || !image.storage_path.startsWith(`${user.id}/${companionId}/`)) redirect(`/workspace/companions/${companionId}/studio?error=action`);
  const { data: companion } = await supabase.from("companions").select("avatar_path").eq("id", companionId).eq("user_id", user.id).maybeSingle();
  if (companion?.avatar_path === image.storage_path) {
    await supabase.from("companions").update({ avatar_path: null }).eq("id", companionId).eq("user_id", user.id);
  }
  const { error: removeError } = await supabase.storage.from("companion-media").remove([image.storage_path]);
  if (removeError) redirect(`/workspace/companions/${companionId}/studio?error=action`);
  const { error: deleteError } = await supabase.from("generated_images").delete().eq("id", imageId).eq("user_id", user.id);
  if (deleteError) redirect(`/workspace/companions/${companionId}/studio?error=action`);
  redirect(`/workspace/companions/${companionId}/studio?status=deleted`);
}
