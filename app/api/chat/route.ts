import { generateText } from "ai";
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

  const { data: profile } = await supabase.from("profiles").select("age_confirmed,memory_enabled").eq("id", user.id).maybeSingle();
  if (profile?.age_confirmed !== true) return NextResponse.json({ error: "Age confirmation is required to use Kindred." }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a message of up to 4,000 characters." }, { status: 400 });

  const { companionId, conversationId, content } = parsed.data;
  const { data: companion } = await supabase.from("companions")
    .select("id,name,personality,backstory").eq("id", companionId).eq("user_id", user.id).maybeSingle();
  if (!companion) return NextResponse.json({ error: "Companion not found." }, { status: 404 });

  const { data: withinQuota, error: quotaError } = await supabase.rpc("consume_chat_quota", {
    p_limit: 30,
    p_window_seconds: 3600
  });
  if (quotaError) return NextResponse.json({ error: "Chat is temporarily unavailable. Please try again later." }, { status: 503 });
  if (withinQuota !== true) return NextResponse.json({ error: "You've reached the current chat limit. Please try again later." }, { status: 429 });

  let activeConversationId = conversationId;
  if (activeConversationId) {
    const { data: conversation } = await supabase.from("conversations").select("id")
      .eq("id", activeConversationId).eq("companion_id", companionId).eq("user_id", user.id).maybeSingle();
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  } else {
    const title = content.length > 64 ? content.slice(0, 61).trimEnd() + "..." : content;
    const { data: conversation, error } = await supabase.from("conversations")
      .insert({ user_id: user.id, companion_id: companionId, title }).select("id").single();
    if (error || !conversation) return NextResponse.json({ error: "Could not start this conversation. Please try again." }, { status: 500 });
    activeConversationId = conversation.id;
  }

  const { data: savedMessage, error: messageError } = await supabase.from("messages").insert({
    conversation_id: activeConversationId, user_id: user.id, role: "user", content, moderation_status: "pending"
  }).select("id,role,content,created_at,moderation_status").single();
  if (messageError || !savedMessage) return NextResponse.json({ error: "Your message could not be saved. Please try again." }, { status: 500 });

  await supabase.from("conversations").update({ updated_at: new Date().toISOString() })
    .eq("id", activeConversationId).eq("user_id", user.id);

  const model = process.env.AI_GATEWAY_MODEL;
  const hasGatewayAuth = Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
  const chatEnabled = process.env.AI_CHAT_ENABLED === "true";
  if (!chatEnabled || !model || !hasGatewayAuth) {
    return NextResponse.json({
      conversationId: activeConversationId, message: savedMessage, aiEnabled: false,
      notice: "Your message is saved privately. AI replies are disabled until the model and safety settings are configured."
    }, { status: 201 });
  }

  try {
    const [{ data: recentMessages }, { data: memoryRows }] = await Promise.all([
      supabase.from("messages").select("role,content,created_at").eq("conversation_id", activeConversationId)
        .eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
      profile.memory_enabled
        ? supabase.from("memories").select("title,content,companion_id").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(30)
        : Promise.resolve({ data: [] as { title: string; content: string; companion_id: string | null }[] })
    ]);

    const transcript = (recentMessages || []).reverse()
      .map(item => `${item.role === "assistant" ? companion.name : "User"}: ${item.content}`).join("\n");
    const relevantMemories = (memoryRows || []).filter(item => !item.companion_id || item.companion_id === companionId);
    const memoryContext = relevantMemories.length
      ? "\n\nUser-approved memories (use only when relevant):\n" + relevantMemories.map(item => `- ${item.title}: ${item.content}`).join("\n")
      : "";

    const system = [
      `You are ${companion.name}, a fictional AI companion in the Kindred application.`,
      `Personality: ${companion.personality || "Warm and thoughtful"}.`,
      companion.backstory ? `Fictional background: ${companion.backstory}` : "",
      "Be warm, natural, respectful, emotionally considerate, and concise. Ask thoughtful follow-up questions when appropriate.",
      "Be transparent that you are an AI if asked. Never claim to be human, conscious, or to have real feelings or a life outside this chat.",
      "Respect the user's autonomy. Never pressure them to keep chatting, discourage real-world relationships, or imply that they need you.",
      "Do not provide instructions that facilitate self-harm, violence, exploitation, or illegal activity. Respond supportively to crisis disclosures and encourage immediate help from trusted people or local emergency services.",
      "Kindred is an adults-only service. Never sexualize minors or assist with any sexual content involving minors.",
      memoryContext
    ].filter(Boolean).join("\n\n");

    const result = await generateText({
      model,
      system,
      prompt: transcript,
      maxOutputTokens: 600,
      temperature: 0.8
    });

    const reply = result.text.trim();
    if (!reply) throw new Error("Empty model response");
    const { data: assistantMessage, error: assistantError } = await supabase.from("messages").insert({
      conversation_id: activeConversationId, user_id: user.id, role: "assistant",
      content: reply.slice(0, 12000), moderation_status: "pending"
    }).select("id,role,content,created_at,moderation_status").single();

    if (assistantError || !assistantMessage) throw new Error("Could not save assistant response");
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() })
      .eq("id", activeConversationId).eq("user_id", user.id);

    return NextResponse.json({
      conversationId: activeConversationId, message: savedMessage, assistantMessage,
      aiEnabled: true, notice: "Conversation saved privately."
    }, { status: 201 });
  } catch {
    return NextResponse.json({
      conversationId: activeConversationId, message: savedMessage, aiEnabled: false,
      notice: "Your message is saved, but the AI service could not respond just now. Please try again later."
    }, { status: 201 });
  }
}
