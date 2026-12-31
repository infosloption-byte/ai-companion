import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { uploadCompanionImage, setCompanionAvatar, deleteCompanionImage } from "./actions";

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

  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-10 sm:px-8">
    <Link href={`/workspace/companions/${id}`} className="text-xs text-[#cdb4df] hover:text-white">← Back to companion</Link>
    <section className="mt-8">
      <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c3a8d6]">COMPANION STUDIO</p>
      <h1 className="display mt-3 text-4xl font-bold">{companion.name}&apos;s Photo Studio</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#9791a2]">Keep your companion&apos;s visual references and profile image together in a private gallery. Image generation will be added when a provider and usage budget are approved.</p>
    </section>
    {query.error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-200">{query.error === "type" ? "Please upload a JPG, PNG or WebP image." : query.error === "size" ? "Images must be 8 MB or smaller." : "We couldn’t complete that image action. Please try again."}</p>}
    {query.status === "uploaded" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Your image was uploaded to your private gallery.</p>}
    {query.status === "avatar" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Companion profile image updated.</p>}
    {query.status === "deleted" && <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-200">Image removed from your gallery.</p>}

    <section className="card mt-7 grid gap-6 p-5 sm:grid-cols-[180px_1fr] sm:p-7">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/[.04]">
        {avatarUrl ? <Image src={avatarUrl} alt={`${companion.name} profile image`} fill unoptimized className="object-cover"/> : <div className="grid h-full place-items-center text-5xl text-[#d6a9ce]">{companion.name.slice(0,1).toUpperCase()}</div>}
      </div>
      <div className="flex flex-col justify-center">
        <h2 className="display text-xl font-bold">Profile image</h2>
        <p className="mt-2 max-w-xl text-xs leading-6 text-[#918a9c]">Upload a visual reference or portrait to use as this companion&apos;s profile image. Files are stored privately and only accessible to your account.</p>
        <form action={uploadCompanionImage} encType="multipart/form-data" className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="companion_id" value={id}/>
          <div className="min-w-0 flex-1"><label htmlFor="companion-image" className="mb-2 block text-xs font-medium">Choose image (JPG, PNG or WebP · max 8 MB)</label><input id="companion-image" name="image" type="file" accept="image/jpeg,image/png,image/webp" required className="field text-xs"/></div>
          <button className="btn-primary shrink-0 text-xs">Upload image</button>
        </form>
      </div>
    </section>

    <section className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="display text-2xl font-bold">Private image gallery</h2><p className="mt-2 text-xs text-[#918a9c]">Images uploaded for {companion.name}.</p></div><span className="text-xs text-[#817b8b]">{images?.length || 0} images</span></div>
      {!images?.length ? <div className="card mt-5 p-10 text-center"><p className="text-sm font-semibold">Your gallery is ready</p><p className="mt-2 text-xs text-[#918a9c]">Upload the first companion image to start building a visual collection.</p></div> : <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{images.map((image) => {
        const url = image.storage_path ? urls.get(image.storage_path) : undefined;
        return <article key={image.id} className="overflow-hidden rounded-2xl border border-white/[.08] bg-white/[.025]">
          <div className="relative aspect-square bg-white/[.04]">{url ? <Image src={url} alt={image.prompt || "Companion image"} fill unoptimized className="object-cover"/> : <div className="grid h-full place-items-center text-xs text-[#817b8b]">Image unavailable</div>}</div>
          <div className="p-3"><p className="truncate text-[11px] text-[#c9c1d2]">{image.prompt || "Companion image"}</p><div className="mt-3 flex flex-wrap gap-2"><form action={setCompanionAvatar}><input type="hidden" name="companion_id" value={id}/><input type="hidden" name="image_id" value={image.id}/><button className="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#d8c3e2] hover:bg-white/[.06]">Use as profile</button></form><form action={deleteCompanionImage}><input type="hidden" name="companion_id" value={id}/><input type="hidden" name="image_id" value={image.id}/><button className="rounded-lg border border-red-300/10 px-2 py-1.5 text-[10px] text-red-200/80 hover:bg-red-300/10">Delete</button></form></div></div>
        </article>;
      })}</div>}
    </section>
  </main>;
}
