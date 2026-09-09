"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { LogOut, User as UserIcon } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface HeaderProps {
  userEmail?: string | null;
  userAvatarUrl?: string | null;
}

export function Header({ userEmail, userAvatarUrl }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-border px-4 md:px-6">
      <div className="md:hidden">
        <span className="text-lg font-semibold tracking-tight">Doto</span>
      </div>

      {/* Spacer for desktop (page title can go here later) */}
      <div className="hidden md:block" />

      <div className="flex items-center gap-3">
        {/* Theme toggle visible on mobile header since sidebar is hidden */}
        <div className="md:hidden">
          <ThemeToggle />
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border bg-muted transition hover:opacity-80"
            aria-label="User menu"
          >
            {userAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={userAvatarUrl}
                alt="Profile"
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
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive transition hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
