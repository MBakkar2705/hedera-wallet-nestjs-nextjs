"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getUserManager } from "@/lib/user-manager";

// Keycloak sends the browser back here with a code, which the library
// exchanges for the tokens.
export default function CallbackPage() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // The code can be used once, and React runs an effect twice in development.
    if (started.current) return;
    started.current = true;

    getUserManager()
      .signinRedirectCallback()
      // A navigation inside the application: a full reload would lose the
      // token, which is in memory only.
      .then(
        () => router.replace("/"),
        () => setFailed(true),
      );
  }, [router]);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-6 py-10">
      {failed ? (
        <>
          <p role="alert">The sign-in failed.</p>
          <Link href="/" className="font-medium text-brand underline">
            Back to the home page
          </Link>
        </>
      ) : (
        <p>Signing in…</p>
      )}
    </main>
  );
}
