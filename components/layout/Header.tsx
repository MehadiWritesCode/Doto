"use client";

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

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, User as UserIcon, X } from "lucide-react";

interface HeaderProps {
  userEmail?: string | null;
  userAvatarUrl?: string | null;
}

export function Header({ userEmail, userAvatarUrl }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const router = useRouter();
  // On Notes (desktop) only the avatar floats over the top bar, saving a whole row
  const compact = usePathname() === "/notes";

  const handleLogout = async () => {
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className={`flex h-16 shrink-0 items-center justify-between border-b border-border px-4 md:px-6 ${compact ? "md:absolute md:top-0 md:right-0 md:z-40 md:h-12 md:border-0 md:px-3" : ""}`}>
      <div className="md:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-light.png" alt="Doto" className="h-7 w-auto dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-dark.png" alt="Doto" className="hidden h-7 w-auto dark:block" />
      </div>

      {/* Spacer for desktop (page title can go here later) */}
      <div className="hidden md:block" />

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border bg-muted transition hover:opacity-80 active:scale-90 active:opacity-70"
            aria-label="User menu"
          >
            {userAvatarUrl && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={userAvatarUrl}
                alt="Profile"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserIcon className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          {menuOpen && (
            <>
              {/* Backdrop to close menu on outside click */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-border bg-popover p-1 shadow-lg">
                {userEmail && (
                  <div className="border-b border-border px-3 py-2">
                    <p className="truncate text-sm font-medium text-popover-foreground">
                      {userEmail}
                    </p>
                  </div>
                )}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive transition hover:bg-destructive/10 active:scale-[0.98] active:bg-destructive/15"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Logout confirmation modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => !loggingOut && setConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Log out?
              </h2>
              <button
                onClick={() => setConfirmOpen(false)}
                disabled={loggingOut}
                aria-label="Close"
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground active:scale-90 active:bg-accent disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-sm text-muted-foreground">
              {userEmail
                ? `You'll be signed out of ${userEmail} on this device.`
                : "You'll need to sign in again to continue."}
            </p>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setConfirmOpen(false)}
                disabled={loggingOut}
                className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent active:scale-[0.98] active:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex-1 rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground transition hover:opacity-90 active:scale-[0.98] active:opacity-80 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loggingOut ? "Logging out..." : "Log out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
