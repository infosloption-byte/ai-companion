import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const [
    profileResult,
    companionsResult,
    conversationsResult,
    messagesResult,
    memoriesResult,
    imagesResult,
    reportsResult
  ] = await Promise.all([
    supabase.from("profiles").select("id,display_name,age_confirmed,memory_enabled,created_at,updated_at").eq("id", user.id).maybeSingle(),
    supabase.from("companions").select("id,name,personality,backstory,visual_description,avatar_path,visual_reference_path,created_at,updated_at").eq("user_id", user.id),
    supabase.from("conversations").select("id,companion_id,title,created_at,updated_at").eq("user_id", user.id),
    supabase.from("messages").select("id,conversation_id,role,content,moderation_status,created_at").eq("user_id", user.id),
    supabase.from("memories").select("id,companion_id,category,title,content,source_message_id,created_at,updated_at").eq("user_id", user.id),
    supabase.from("generated_images").select("id,companion_id,prompt,storage_path,status,created_at").eq("user_id", user.id),
    supabase.from("safety_reports").select("id,category,details,status,created_at").eq("user_id", user.id)
  ]);

  const results = [profileResult, companionsResult, conversationsResult, messagesResult, memoriesResult, imagesResult, reportsResult];
  if (results.some((result) => result.error)) {
    return NextResponse.json({ error: "Your export could not be prepared. Please try again." }, { status: 500 });
  }

  const exportData = {
    product: "Kindred",
    exportVersion: 1,
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      createdAt: user.created_at,
      emailConfirmedAt: user.email_confirmed_at
    },
    profile: profileResult.data,
    companions: companionsResult.data,
    conversations: conversationsResult.data,
    messages: messagesResult.data,
    memories: memoriesResult.data,
    generatedImages: imagesResult.data,
    safetyReports: reportsResult.data,
    note: "Image and companion media storage paths are included as metadata. Binary media files are not embedded in this JSON export."
  };

  const filename = `kindred-data-export-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(exportData, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0"
    }
  });
}
