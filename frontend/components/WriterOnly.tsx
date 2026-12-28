"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { Callout } from "./ui/Callout";

// A form that changes something, or asks for a key to sign with. A reader sees
// a message instead: the backend would refuse the request.
export function WriterOnly({ children }: { children: ReactNode }) {
  const { state } = useAuth();

  if (state.status === "signedIn" && state.canWrite) return children;

  return (
    <Callout tone="info">
      <p>Your account can only read. This action needs the writer role.</p>
    </Callout>
  );
}
