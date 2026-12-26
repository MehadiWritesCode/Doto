/*
 * Doto - A personal smart todo app
 * Copyright (C) 2026 Md. Mehadi Hasan
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Licensed under the GNU AGPL-3.0-only, with additional terms under
 * Section 7 of the AGPL-3.0. See LICENSE and NOTICE for details.
 *
 * Original Author: Md. Mehadi Hasan
 */

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";
import { Header } from "@/components/layout/Header";
import { ChatAssistant } from "@/components/chat/ChatAssistant";
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Defense in depth — middleware already protects this route group,
  // but this guarantees the layout never renders without a user.
  if (!user) {
    redirect("/login");
  }

  const userEmail = user.email ?? null;
  const userAvatarUrl = user.user_metadata?.avatar_url ?? null;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header userEmail={userEmail} userAvatarUrl={userAvatarUrl} />

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">{children}</main>
      </div>

      <BottomNav />
      <ChatAssistant key={user.id} userId={user.id} />
    </div>
  );
}
