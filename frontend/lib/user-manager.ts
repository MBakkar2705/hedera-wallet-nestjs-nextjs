import {
  InMemoryWebStorage,
  UserManager,
  WebStorageStateStore,
} from "oidc-client-ts";
import { AUTH_AUTHORITY, AUTH_CLIENT_ID } from "./auth-config";

let manager: UserManager | null = null;

// The object of the library that talks to Keycloak. It is built at the first
// use, never on the server: it needs the window of the browser.
export function getUserManager(): UserManager {
  if (manager === null) {
    manager = new UserManager({
      authority: AUTH_AUTHORITY,
      client_id: AUTH_CLIENT_ID,
      redirect_uri: `${window.location.origin}/auth/callback`,
      post_logout_redirect_uri: `${window.location.origin}/`,
      // Authorization code flow. The library adds PKCE (S256) to it.
      response_type: "code",
      scope: "openid profile",
      // The user and the tokens stay in memory: a reload of the page signs out.
      // Only the state of a sign-in request goes through localStorage, for the
      // time of the redirect.
      userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
      // The token is renewed before it expires.
      automaticSilentRenew: true,
    });
  }
  return manager;
}
