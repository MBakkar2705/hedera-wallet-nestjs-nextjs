"use client";

import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";

// The sign-in and sign-out buttons of the header.
export function AuthControls() {
  const { state, signIn, signOut } = useAuth();

  if (state.status === "loading") return null;

  if (state.status === "signedOut") {
    return (
      <Button onClick={signIn} disabled={state.signingIn}>
        {state.signingIn ? "Signing in…" : "Sign in"}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-medium">{state.userName}</span>
      <Button variant="secondary" onClick={signOut}>
        Sign out
      </Button>
    </div>
  );
}
