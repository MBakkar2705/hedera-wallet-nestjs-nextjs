import { User } from "oidc-client-ts";
import { AUTH_AUTHORITY } from "./auth-config";
import { getUserManager } from "./user-manager";

describe("getUserManager", () => {
  it("asks for a code for the client of the web interface", () => {
    const { settings } = getUserManager();

    expect(settings.authority).toBe(AUTH_AUTHORITY);
    expect(settings.client_id).toBe("hedera-wallet-frontend");
    expect(settings.response_type).toBe("code");
  });

  it("comes back to this application after sign-in and sign-out", () => {
    const { settings } = getUserManager();

    expect(settings.redirect_uri).toBe(
      `${window.location.origin}/auth/callback`,
    );
    expect(settings.post_logout_redirect_uri).toBe(
      `${window.location.origin}/`,
    );
  });

  it("keeps the user and the tokens out of the storage of the browser", async () => {
    const manager = getUserManager();
    const user = new User({
      access_token: "not-a-real-token",
      token_type: "Bearer",
      profile: { sub: "1", iss: "test", aud: "test", exp: 0, iat: 0 },
    });

    await manager.storeUser(user);

    expect(await manager.getUser()).not.toBeNull();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });

  it("gives the same object each time", () => {
    expect(getUserManager()).toBe(getUserManager());
  });
});
