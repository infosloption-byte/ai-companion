import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ChatPanel from "./chat-panel";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ conversation?: string; new?: string }>;
};

export default async function CompanionChatPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: companion } = await supabase.from("companions")
    .select("id,name").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!companion) notFound();

  let conversation: { id: string } | null = null;
  if (query.conversation) {
    const { data } = await supabase.from("conversations").select("id")
      .eq("id", query.conversation).eq("user_id", user.id).eq("companion_id", id).maybeSingle();
    if (!data) notFound();
    conversation = data;
  } else if (query.new !== "1") {
    const { data } = await supabase.from("conversations").select("id")
      .eq("user_id", user.id).eq("companion_id", id)
      .order("updated_at", { ascending: false }).limit(1).maybeSingle();
    conversation = data;
  }

  let messages: { id: string; role: "user" | "assistant"; content: string; created_at: string; moderation_status: string }[] = [];
  if (conversation) {
    const { data } = await supabase.from("messages")
      .select("id,role,content,created_at,moderation_status")
      .eq("conversation_id", conversation.id).eq("user_id", user.id)
      .order("created_at", { ascending: true }).limit(100);
    messages = (data || []) as typeof messages;
  }

  return <ChatPanel
    companionId={companion.id}
    companionName={companion.name}
    initialConversationId={conversation?.id || null}
    initialMessages={messages}
  />;
}
