"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "oidc-client-ts";
import { setAccessToken } from "./auth-token";
import { hasWriterRole } from "./roles";
import { getUserManager } from "./user-manager";

export type AuthState =
  | { status: "loading" }
  | {
      status: "signedOut";
      reason?: "expired" | "unreachable";
      signingIn?: boolean;
    }
  | { status: "signedIn"; userName: string; canWrite: boolean };

export interface Auth {
  state: AuthState;
  signIn: () => void;
  signOut: () => void;
}

const AuthContext = createContext<Auth | null>(null);

// Says to the whole application who is signed in. The library keeps the user
// and renews the token; this provider follows its events and hands the token
// to the API client.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    const manager = getUserManager();

    function signedIn(user: User) {
      setAccessToken(user.access_token);
      setState({
        status: "signedIn",
        userName: user.profile.preferred_username ?? "",
        canWrite: hasWriterRole(user.access_token),
      });
    }

    function signedOut(reason?: "expired") {
      setAccessToken(null);
      setState({ status: "signedOut", reason });
    }

    manager.getUser().then(
      (user) => (user && !user.expired ? signedIn(user) : signedOut()),
      () => signedOut(),
    );

    const removers = [
      // After the sign-in, and each time the token has been renewed.
      manager.events.addUserLoaded(signedIn),
      manager.events.addUserUnloaded(() => signedOut()),
      // The token ran out and could not be renewed.
      manager.events.addAccessTokenExpired(() => signedOut("expired")),
    ];
    return () => removers.forEach((remove) => remove());
  }, []);

  const value = useMemo<Auth>(
    () => ({
      state,
      signIn: () => {
        // The page leaves for Keycloak. It stays here if Keycloak cannot be
        // reached.
        setState({ status: "signedOut", signingIn: true });
        getUserManager()
          .signinRedirect()
          .then(
            // Resolves only if the browser comes back to this page with Back.
            () => setState({ status: "signedOut" }),
            () => {
              setAccessToken(null);
              setState({ status: "signedOut", reason: "unreachable" });
            },
          );
      },
      signOut: () => {
        // Ends the session at Keycloak too. If Keycloak cannot be reached,
        // only the local sign-in is removed.
        const manager = getUserManager();
        manager.signoutRedirect().catch(() => manager.removeUser());
      },
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
