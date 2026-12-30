"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const reportSchema = z.object({
  category: z.enum(["unsafe_response", "privacy", "harassment", "account_security", "other"]),
  details: z.string().trim().max(2000)
});

export async function submitSafetyReport(formData: FormData) {
  const parsed = reportSchema.safeParse({
    category: formData.get("category"),
    details: formData.get("details") || ""
  });
  if (!parsed.success) redirect("/workspace/safety/report?error=invalid");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("safety_reports").insert({
    user_id: user.id,
    category: parsed.data.category,
    details: parsed.data.details
  });
  if (error) redirect("/workspace/safety/report?error=submit");
  redirect("/workspace/safety/report?submitted=1");
}
