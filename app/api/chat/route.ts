import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const payloadSchema = z.object({
  companionId: z.string().uuid(),
  conversationId: z.string().uuid().optional(),
  content: z.string().trim().min(1).max(4000)
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
  if (!user.email_confirmed_at) return NextResponse.json({ error: "Please confirm your email before chatting." }, { status: 403 });

  const { data: profile } = await supabase.from("profiles").select("age_confirmed").eq("id", user.id).maybeSingle();
  if (profile?.age_confirmed !== true) return NextResponse.json({ error: "Age confirmation is required to use Kindred." }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a message of up to 4,000 characters." }, { status: 400 });

  const { companionId, conversationId, content } = parsed.data;
  const { data: companion } = await supabase.from("companions").select("id").eq("id", companionId).eq("user_id", user.id).maybeSingle();
  if (!companion) return NextResponse.json({ error: "Companion not found." }, { status: 404 });

  let activeConversationId = conversationId;
  if (activeConversationId) {
    const { data: conversation } = await supabase.from("conversations").select("id").eq("id", activeConversationId).eq("companion_id", companionId).eq("user_id", user.id).maybeSingle();
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  } else {
    const title = content.length > 64 ? content.slice(0, 61).trimEnd() + "..." : content;
    const { data: conversation, error } = await supabase.from("conversations").insert({ user_id: user.id, companion_id: companionId, title }).select("id").single();
    if (error || !conversation) return NextResponse.json({ error: "Could not start this conversation. Please try again." }, { status: 500 });
    activeConversationId = conversation.id;
  }

  const { data: savedMessage, error: messageError } = await supabase.from("messages").insert({
    conversation_id: activeConversationId,
    user_id: user.id,
    role: "user",
    content,
    moderation_status: "pending"
  }).select("id,role,content,created_at,moderation_status").single();

  if (messageError || !savedMessage) return NextResponse.json({ error: "Your message could not be saved. Please try again." }, { status: 500 });
  await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", activeConversationId).eq("user_id", user.id);

  return NextResponse.json({
    conversationId: activeConversationId,
    message: savedMessage,
    aiEnabled: false,
    notice: "Your message is saved privately. AI replies will become available when the Kindred AI service is configured."
  }, { status: 201 });
}
