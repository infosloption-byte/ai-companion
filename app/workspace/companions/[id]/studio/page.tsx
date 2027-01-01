import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { generateCompanionImage, uploadCompanionImage, setCompanionAvatar, deleteCompanionImage } from "./actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string; error?: string }> };

export default async function CompanionStudioPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: companion } = await supabase.from("companions").select("id,name,avatar_path,visual_description").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!companion) notFound();
  const { data: images } = await supabase.from("generated_images").select("id,prompt,storage_path,status,created_at").eq("user_id", user.id).eq("companion_id", id).order("created_at", { ascending: false }).limit(60);
  const paths = [...new Set([companion.avatar_path, ...(images || []).map((image) => image.storage_path)].filter((path): path is string => Boolean(path)))];
  const signed = paths.length ? await supabase.storage.from("companion-media").createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data || []).map((item) => [item.path, item.signedUrl]));
  const avatarUrl = companion.avatar_path ? urls.get(companion.avatar_path) : undefined;
  const provider = (process.env.IMAGE_GENERATION_PROVIDER || "gemini").toLowerCase();
  const providerKey = provider === "gemini" ? process.env.GEMINI_API_KEY : provider === "muse" ? process.env.META_MODEL_API_KEY : process.env.IMAGE_GENERATION_API_KEY;
  const generationReady = process.env.IMAGE_GENERATION_ENABLED === "true" && Boolean(providerKey) && (provider !== "custom" || Boolean(process.env.IMAGE_GENERATION_API_BASE_URL));

  const errorMessages: Record<string, string> = {
    type: "Please upload a JPG, PNG or WebP image.",
    size: "Images must be 8 MB or smaller.",
    prompt: "Describe the scene or pose you want to create.",
    disabled: "AI image generation is currently switched off.",
    configuration: "The selected image-generation provider is not configured. Check its server-side API key, model and endpoint settings.",
    email: "Please confirm your email before generating images.",
    age: "Age confirmation is required to use Kindred.",
    limit: "You have reached the limit of 5 AI images for this companion in 24 hours.",
    generation: "The image process failed unexpectedly. Please try again later.",
    gemini_key: "Gemini rejected the API key. Check the GEMINI_API_KEY and Google AI billing or model access.",
    muse_key: "Muse rejected the API key. Check the META_MODEL_API_KEY in your server environment.",
    muse_billing: "Meta Muse billing is not enabled for this team or has a billing issue. Resolve billing verification in Meta Model API settings, then try again.",
    muse_quota: "Muse reported a quota or rate limit. Check your Meta Model API usage and billing.",
    muse_unavailable: "Muse is temporarily unavailable. Please wait before trying again.",
    muse_request: "Muse rejected the image request. Check the selected model and request settings.",
    custom_key: "The configured image API rejected its key. Check IMAGE_GENERATION_API_KEY.",
    custom_quota: "The configured image API reported a quota or rate limit.",
    custom_unavailable: "The configured image API is temporarily unavailable.",
    custom_request: "The configured image API rejected the request. Check its endpoint, model and API compatibility.",
    gemini_quota: "Gemini reported a quota or rate limit. Check your Google AI plan, billing and model limits before trying again.",
    gemini_unavailable: "Gemini is temporarily unavailable. Please wait before trying again.",
    gemini_request: "Gemini rejected the image request. Check the model configuration and request settings.",
    image_response: "The selected image provider did not return a supported base64 image. No gallery image was saved.",
    image_too_large: "The generated image is larger than Kindred’s 8 MB limit. Try a simpler prompt or lower image size.",
    storage: "The provider generated the image, but Kindred could not upload it to private storage. Check the companion-media bucket and its policies.",
    database: "The image uploaded, but Kindred could not save its gallery record. The temporary upload was cleaned up; please contact support if this continues.",
    upload: "The image could not be uploaded. Please try again.",
    action: "We couldn’t complete that image action. Please try again."
  };

  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-10 sm:px-8">
    <Link href={`/workspace/companions/${id}`} className="text-xs text-[#cdb4df] hover:text-white">← Back to companion</Link>
    <section className="mt-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">COMPANION STUDIO</p>
      <h1 className="display mt-3 text-4xl font-bold">{companion.name}&apos;s Photo Studio</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#9791a2]">Create new portraits and scenes for your companion, then keep every result in a private gallery. The companion&apos;s visual description is used to guide each generation.</p>
    </section>
    {query.error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{errorMessages[query.error] || errorMessages.action}</p>}
    {query.status === "uploaded" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Your image was uploaded to your private gallery.</p>}
    {query.status === "generated" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Your AI-generated image is saved in the private gallery.</p>}
    {query.status === "avatar" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Companion profile image updated.</p>}
    {query.status === "deleted" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Image removed from your gallery.</p>}

    <section className="card mt-7 grid gap-6 p-5 sm:grid-cols-[180px_1fr] sm:p-7">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/[.04]">
        {avatarUrl ? <Image src={avatarUrl} alt={`${companion.name} profile image`} fill unoptimized className="object-cover"/> : <div className="grid h-full place-items-center text-5xl text-[#d6a9ce]">{companion.name.slice(0,1).toUpperCase()}</div>}
      </div>
      <div className="flex flex-col justify-center">
        <h2 className="display text-xl font-bold">Profile image</h2>
        <p className="mt-2 max-w-xl text-xs leading-6 text-[#918a9c]">Choose any gallery image as the companion&apos;s profile image. Files are stored privately and only accessible to your account.</p>
        <form action={uploadCompanionImage} encType="multipart/form-data" className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="companion_id" value={id}/>
          <div className="min-w-0 flex-1"><label htmlFor="companion-image" className="mb-2 block text-xs font-medium">Upload reference (JPG, PNG or WebP · max 8 MB)</label><input id="companion-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" required className="field text-xs"/></div>
          <button className="btn-primary shrink-0 text-xs">Upload image</button>
        </form>
      </div>
    </section>

    <section className="card mt-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#c3a8d6]">AI IMAGE GENERATOR</p><h2 className="display mt-2 text-2xl font-bold">Create a new image</h2><p className="mt-1 text-[10px] text-[#a99ab7]">Provider: {provider === "muse" ? "Meta Muse" : provider === "custom" ? "Custom API" : "Google Gemini"}</p></div>
        <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-[#a9a0b2]">Up to 5 images / 24h</span>
      </div>
      <p className="mt-2 max-w-2xl text-xs leading-6 text-[#918a9c]">Describe a moment, outfit, expression or setting. Kindred combines your idea with the companion&apos;s saved visual identity and personality.</p>
      {!generationReady ? <div className="mt-5 rounded-xl border border-amber-300/15 bg-amber-300/[.05] p-4"><p className="text-xs font-semibold text-[#e7d2a5]">AI generation is not enabled yet</p><p className="mt-1 text-xs leading-5 text-[#aaa0ae]">Configure the selected image provider and its server-side API key to enable image generation. API keys are never sent to the browser.</p></div> : <form action={generateCompanionImage} className="mt-5 grid gap-4">
        <input type="hidden" name="companion_id" value={id}/>
        <div><label htmlFor="image-idea" className="mb-2 block text-xs font-medium">What should {companion.name} be doing?</label><textarea id="image-idea" name="image_idea" required maxLength={500} rows={3} placeholder="E.g. a relaxed outdoor portrait at golden hour, wearing a soft blue linen shirt..." className="field min-h-24 w-full resize-y text-sm"/></div>
        <div><label htmlFor="image-style" className="mb-2 block text-xs font-medium">Visual style</label><select id="image-style" name="image_style" className="field w-full text-sm"><option value="photorealistic">Photorealistic</option><option value="cinematic">Cinematic portrait</option><option value="illustration">Digital illustration</option></select></div>
        <button className="btn-primary w-full text-xs sm:w-auto sm:justify-self-start">Generate image</button>
      </form>}
    </section>

    <section className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="display text-2xl font-bold">Private image gallery</h2><p className="mt-2 text-xs text-[#918a9c]">Generated and uploaded images for {companion.name}.</p></div><span className="text-xs text-[#817b8b]">{images?.length || 0} images</span></div>
      {!images?.length ? <div className="card mt-5 p-10 text-center"><p className="text-sm font-semibold">Your gallery is ready</p><p className="mt-2 text-xs text-[#918a9c]">Generate or upload your first companion image to start building a visual collection.</p></div> : <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{images.map((image) => {
        const url = image.storage_path ? urls.get(image.storage_path) : undefined;
        return <article key={image.id} className="overflow-hidden rounded-2xl border border-white/[.08] bg-white/[.025]">
          <div className="relative aspect-square bg-white/[.04]">{url ? <Image src={url} alt={image.prompt || "Companion image"} fill unoptimized className="object-cover"/> : <div className="grid h-full place-items-center text-xs text-[#817b8b]">Image unavailable</div>}</div>
          <div className="p-3"><p className="truncate text-[11px] text-[#c9c1d2]">{image.prompt || "Companion image"}</p><div className="mt-3 flex flex-wrap gap-2"><form action={setCompanionAvatar}><input type="hidden" name="companion_id" value={id}/><input type="hidden" name="image_id" value={image.id}/><button className="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#d8c3e2] hover:bg-white/[.06]">Use as profile</button></form><form action={deleteCompanionImage}><input type="hidden" name="companion_id" value={id}/><input type="hidden" name="image_id" value={image.id}/><button className="rounded-lg border border-red-300/10 px-2 py-1.5 text-[10px] text-red-200/80 hover:bg-red-300/10">Delete</button></form></div></div>
        </article>;
      })}</div>}
    </section>
  </main>;
}
