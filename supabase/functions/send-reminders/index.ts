import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "https://esm.sh/web-push@3.6.7";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY")!;
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY")!;
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT")!;

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const now = new Date().toISOString();

  // Find all due, unsent reminders along with their task title
  const { data: dueReminders, error } = await supabase
    .from("task_reminders")
    .select("id, user_id, remind_at, tasks(title)")
    .eq("sent", false)
    .lte("remind_at", now);

  if (error) {
    console.error("Failed to fetch reminders:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
    });
  }

  if (!dueReminders || dueReminders.length === 0) {
    return new Response(JSON.stringify({ message: "No reminders due" }), {
      status: 200,
    });
  }

  let sentCount = 0;
  let failedCount = 0;
  const sentReminderIds: string[] = [];

  for (const reminder of dueReminders) {
    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", reminder.user_id);

    if (!subscriptions || subscriptions.length === 0) {
      sentReminderIds.push(reminder.id);
      continue;
    }

    // @ts-expect-ignore — Supabase JS types the join loosely here
    const taskTitle = reminder.tasks?.title || "your task";

    const payload = JSON.stringify({
      title: "⏰ Reminder",
      body: `Don't forget: "${taskTitle}"`,
      url: "/tasks",
    });

    let anySuccess = false;
    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        anySuccess = true;
        sentCount++;
      } catch (err) {
        failedCount++;
        console.error("Reminder push failed:", err);
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await supabase
            .from("push_subscriptions")
            .delete()
            .eq("endpoint", sub.endpoint);
        }
      }
    }

    if (anySuccess || subscriptions.length === 0) {
      sentReminderIds.push(reminder.id);
    }
  }

  // Mark processed reminders as sent so they don't fire again
  if (sentReminderIds.length > 0) {
    await supabase
      .from("task_reminders")
      .update({ sent: true })
      .in("id", sentReminderIds);
  }

  return new Response(
    JSON.stringify({ sent: sentCount, failed: failedCount }),
    { status: 200 }
  );
});
