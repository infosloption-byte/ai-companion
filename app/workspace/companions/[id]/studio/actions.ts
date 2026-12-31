"use server";

import { createHash, randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 8 * 1024 * 1024;
const MAX_AI_IMAGES_PER_24H = 5;
const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const MUSE_ENDPOINT = "https://api.meta.ai/v1/images/generations";
type ImageProvider = "gemini" | "muse" | "custom";
type StandardImageResponse = { data?: Array<{ b64_json?: string; mime_type?: string }> };

type GeminiImageResponse = {
  output_image?: { data?: string; mime_type?: string };
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; data?: string; mime_type?: string }>;
  }>;
};

function isAllowedImage(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (mime === "image/webp") return bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  return false;
}

function extractStandardImage(payload: StandardImageResponse) {
  const image = payload.data?.find((item) => item.b64_json);
  return image?.b64_json ? { data: image.b64_json, mime: image.mime_type || "image/png" } : null;
}

function extractGeminiImage(payload: GeminiImageResponse) {
  if (payload.output_image?.data) {
    return {
      data: payload.output_image.data,
      mime: payload.output_image.mime_type || "image/png",
    };
  }

  for (const step of payload.steps || []) {
    if (step.type !== "model_output") continue;
    for (const item of step.content || []) {
      if (item.type === "image" && item.data) {
        return { data: item.data, mime: item.mime_type || "image/png" };
      }
    }
  }
  return null;
}

export async function generateCompanionImage(formData: FormData) {
  const companionId = String(formData.get("companion_id") || "");
  const idea = String(formData.get("image_idea") || "").trim().slice(0, 500);
  const style = String(formData.get("image_style") || "photorealistic");
  const allowedStyles = ["photorealistic", "cinematic", "illustration"];
  if (!companionId) redirect("/workspace");
  if (!idea) redirect(`/workspace/companions/${companionId}/studio?error=prompt`);
  if (process.env.IMAGE_GENERATION_ENABLED !== "true") redirect(`/workspace/companions/${companionId}/studio?error=disabled`);

  const provider = (process.env.IMAGE_GENERATION_PROVIDER || "gemini").toLowerCase() as ImageProvider;
  if (!["gemini", "muse", "custom"].includes(provider)) redirect(`/workspace/companions/${companionId}/studio?error=configuration`);
  const apiKey = provider === "gemini" ? process.env.GEMINI_API_KEY : provider === "muse" ? process.env.META_MODEL_API_KEY : process.env.IMAGE_GENERATION_API_KEY;
  const model = provider === "gemini" ? process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image" : provider === "muse" ? process.env.MUSE_IMAGE_MODEL || "muse-image-2.0" : process.env.IMAGE_GENERATION_MODEL;
  const endpoint = provider === "muse" ? MUSE_ENDPOINT : provider === "custom" ? process.env.IMAGE_GENERATION_API_BASE_URL : GEMINI_ENDPOINT;
  if (!apiKey || !model || !endpoint) redirect(`/workspace/companions/${companionId}/studio?error=configuration`);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!user.email_confirmed_at) redirect(`/workspace/companions/${companionId}/studio?error=email`);

  const { data: profile } = await supabase.from("profiles").select("age_confirmed").eq("id", user.id).maybeSingle();
  if (profile?.age_confirmed !== true) redirect(`/workspace/companions/${companionId}/studio?error=age`);

  const { data: companion } = await supabase.from("companions")
    .select("id,name,personality,visual_description,avatar_path")
    .eq("id", companionId).eq("user_id", user.id).maybeSingle();
  if (!companion) redirect("/workspace");

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabase.from("generated_images")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id).eq("companion_id", companionId)
    .like("prompt", "AI generated:%").gte("created_at", since);
  if (countError || (count ?? 0) >= MAX_AI_IMAGES_PER_24H) {
    redirect(`/workspace/companions/${companionId}/studio?error=limit`);
  }

  const selectedStyle = allowedStyles.includes(style) ? style : "photorealistic";
  const prompt = [
    "Create one polished, original image of the same fictional adult AI companion described below.",
    `Character name: ${companion.name}.`,
    companion.visual_description ? `Stable visual identity: ${companion.visual_description}.` : "Create a distinctive, coherent adult character appearance and keep it consistent within this image.",
    companion.personality ? `Personality cues for expression and presence: ${companion.personality}.` : "",
    `Requested scene or pose: ${idea}.`,
    `Visual treatment: ${selectedStyle}.`,
    "Keep the character clearly adult. Preserve the same facial structure, hair, eye colour, skin tone, age, and defining features from the visual identity. One subject, clean composition, high-quality lighting, no text, no watermark, no collage, no extra fingers or distorted anatomy.",
    "This is a fictional character, not a real person."
  ].filter(Boolean).join("\n");

  let failureCode = "generation";
  try {
    const isGemini = provider === "gemini";
    failureCode = isGemini ? "gemini" : provider === "muse" ? "muse" : "custom";
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };
    if (isGemini) {
      delete headers.Authorization;
      headers["x-goog-api-key"] = apiKey;
    }
    const requestBody = isGemini
      ? { model, input: [{ type: "text", text: prompt }] }
      : {
          model,
          prompt,
          n: 1,
          output_format: "png",
          response_format: "b64_json",
          safety_identifier: createHash("sha256").update(user.id).digest("hex"),
        };
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(120_000),
      cache: "no-store",
    });

    if (!response.ok) {
      const details = await response.text();
      console.error(`[companion-image] ${provider} API rejected the request`, {
        status: response.status,
        details: details.slice(0, 1200),
      });
      failureCode = response.status === 401 || response.status === 403 ? `${provider}_key` : response.status === 429 ? `${provider}_quota` : response.status >= 500 ? `${provider}_unavailable` : `${provider}_request`;
      throw new Error(`${provider} API error (${response.status})`);
    }
    failureCode = "image_response";
    const payload = await response.json();
    const generated = isGemini
      ? extractGeminiImage(payload as GeminiImageResponse)
      : extractStandardImage(payload as StandardImageResponse);
    if (!generated?.data) throw new Error(`${provider} returned no base64 image`);

    const mime = generated.mime.toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) {
      throw new Error("Unsupported generated image format");
    }
    const bytes = new Uint8Array(Buffer.from(generated.data, "base64"));
    if (!bytes.length || !isAllowedImage(bytes, mime)) {
      throw new Error("Generated image failed validation");
    }
    if (bytes.length > MAX_BYTES) {
      failureCode = "image_too_large";
      throw new Error("Generated image exceeds the 8 MB storage limit");
    }

    const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
    const path = `${user.id}/${companionId}/${randomUUID()}.${ext}`;
    failureCode = "storage";
    const { error: uploadError } = await supabase.storage.from("companion-media")
      .upload(path, bytes, { contentType: mime, cacheControl: "3600", upsert: false });
    if (uploadError) {
      console.error("[companion-image] Supabase Storage upload failed", {
        message: uploadError.message,
      });
      throw new Error("Could not store generated image");
    }

    failureCode = "database";
    const { error: recordError } = await supabase.from("generated_images").insert({
      user_id: user.id,
      companion_id: companionId,
      prompt: `AI generated: ${idea}`,
      storage_path: path,
      status: "ready"
    });
    if (recordError) {
      await supabase.storage.from("companion-media").remove([path]);
      console.error("[companion-image] Database record insert failed", {
        code: recordError.code,
        message: recordError.message,
      });
      throw new Error("Could not save generated image record");
    }

    if (!companion.avatar_path) {
      await supabase.from("companions").update({ avatar_path: path })
        .eq("id", companionId).eq("user_id", user.id);
    }
  } catch (error) {
    console.error("[companion-image] Generation or save failed", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    redirect(`/workspace/companions/${companionId}/studio?error=${failureCode}`);
  }

  redirect(`/workspace/companions/${companionId}/studio?status=generated`);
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
    user_id: user.id, companion_id: companionId, prompt: "Uploaded companion image", storage_path: path, status: "ready"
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
