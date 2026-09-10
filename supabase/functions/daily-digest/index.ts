// Supabase Edge Function — runs on Deno runtime, not Node.js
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

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  // Find all users who have at least one incomplete task due today
  const { data: dueTasks, error: tasksError } = await supabase
    .from("tasks")
    .select("id, user_id, title, priority")
    .eq("completed", false)
    .gte("due_date", startOfToday.toISOString())
    .lte("due_date", endOfToday.toISOString());

  if (tasksError) {
    console.error("Failed to fetch due tasks:", tasksError);
    return new Response(JSON.stringify({ error: tasksError.message }), {
      status: 500,
    });
  }

  if (!dueTasks || dueTasks.length === 0) {
    return new Response(JSON.stringify({ message: "No due tasks today" }), {
      status: 200,
    });
  }

  // Group tasks by user
  const tasksByUser = new Map<string, typeof dueTasks>();
  for (const task of dueTasks) {
    const existing = tasksByUser.get(task.user_id) || [];
    existing.push(task);
    tasksByUser.set(task.user_id, existing);
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const [userId, userTasks] of tasksByUser) {
    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", userId);

    if (!subscriptions || subscriptions.length === 0) continue;

    const count = userTasks.length;
    const highPriorityCount = userTasks.filter((t) => t.priority === "high").length;

    const title = "Good morning! ☀️";
    const body =
      count === 1
        ? `You have 1 task due today: "${userTasks[0].title}"`
        : `You have ${count} tasks due today${
            highPriorityCount > 0 ? ` (${highPriorityCount} high priority)` : ""
          }.`;

    const payload = JSON.stringify({ title, body, url: "/tasks" });

    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sentCount++;
      } catch (err) {
        console.error(`Failed to send to user ${userId}:`, err);
        failedCount++;

        // Clean up stale subscriptions (expired/unsubscribed)
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await supabase
            .from("push_subscriptions")
            .delete()
            .eq("endpoint", sub.endpoint);
        }
      }
    }
  }

  return new Response(
    JSON.stringify({ sent: sentCount, failed: failedCount, usersNotified: tasksByUser.size }),
    { status: 200 }
  );
});
