import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const in72h = new Date(now.getTime() + 72 * 60 * 60 * 1000).toISOString();

  // Escalate to HIGH: due within 24h, not already high, not completed
  const { data: escalatedToHigh, error: highError } = await supabase
    .from("tasks")
    .update({ priority: "high" })
    .lte("due_date", in24h)
    .gte("due_date", now.toISOString())
    .neq("priority", "high")
    .eq("completed", false)
    .select("id");

  // Escalate to MEDIUM: due within 72h, currently low, not completed
  const { data: escalatedToMedium, error: mediumError } = await supabase
    .from("tasks")
    .update({ priority: "medium" })
    .lte("due_date", in72h)
    .gt("due_date", in24h)
    .eq("priority", "low")
    .eq("completed", false)
    .select("id");

  if (highError || mediumError) {
    console.error("Auto-prioritize error:", highError || mediumError);
    return new Response(
      JSON.stringify({ error: (highError || mediumError)?.message }),
      { status: 500 }
    );
  }

  return new Response(
    JSON.stringify({
      escalatedToHigh: escalatedToHigh?.length || 0,
      escalatedToMedium: escalatedToMedium?.length || 0,
    }),
    { status: 200 }
  );
});
