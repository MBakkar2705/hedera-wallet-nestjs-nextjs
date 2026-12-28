"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useActiveAccount } from "@/lib/active-account";
import { useAuth } from "@/lib/auth";

// Every other page calls the API, which asks for a token.
const OPEN_PAGES = ["/", "/auth/callback"];

const MESSAGES = {
  none: "Sign in to use the wallet.",
  expired: "Your session has ended. Sign in again.",
  unreachable: "The sign-in service cannot be reached.",
};

export function RequireSignIn({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state } = useAuth();
  const { account, forget } = useActiveAccount();

  // A private key does not outlive the session of the user who typed it.
  useEffect(() => {
    if (state.status === "signedOut" && account) forget();
  }, [state.status, account, forget]);

  const reason = state.status === "signedOut" ? state.reason : undefined;

  // The same structure whatever the state: the callback page must not be
  // mounted a second time.
  if (OPEN_PAGES.includes(pathname)) {
    return (
      <>
        {reason && (
          <p role="alert" className="mx-auto w-full max-w-4xl px-6 pt-6">
            {MESSAGES[reason]}
          </p>
        )}
        {children}
      </>
    );
  }

  if (state.status === "signedIn") return children;

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      {state.status === "signedOut" && (
        <p>{MESSAGES[state.reason ?? "none"]}</p>
      )}
    </main>
  );
}
