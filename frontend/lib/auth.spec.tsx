import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "./auth";
import { getAccessToken, setAccessToken } from "./auth-token";
import { fakeToken } from "./test-utils";
import { getUserManager } from "./user-manager";

jest.mock("./user-manager", () => ({ getUserManager: jest.fn() }));

type Handler = (user?: unknown) => void;

// A stand-in for the object of the library: no Keycloak, no network. The
// handlers that the provider registers are kept, so a test can raise the
// events of the library.
function fakeManager() {
  const handlers: Record<string, Handler> = {};
  const register = (name: string) => (handler: Handler) => {
    handlers[name] = handler;
    return () => {};
  };

  return {
    handlers,
    getUser: jest.fn().mockResolvedValue(null),
    signinRedirect: jest.fn().mockResolvedValue(undefined),
    signoutRedirect: jest.fn().mockResolvedValue(undefined),
    removeUser: jest.fn().mockResolvedValue(undefined),
    events: {
      addUserLoaded: register("loaded"),
      addUserUnloaded: register("unloaded"),
      addAccessTokenExpired: register("expired"),
    },
  };
}

const USER = {
  access_token: "not-a-real-token",
  expired: false,
  profile: { preferred_username: "writer-demo" },
};

let manager: ReturnType<typeof fakeManager>;

beforeEach(() => {
  manager = fakeManager();
  jest.mocked(getUserManager).mockReturnValue(manager as never);
  setAccessToken(null);
});

// Shows what the provider says.
function Probe() {
  const { state, signIn, signOut } = useAuth();

  return (
    <>
      <p>
        {state.status}
        {state.status === "signedIn" && ` as ${state.userName}`}
        {state.status === "signedOut" && state.reason && ` ${state.reason}`}
        {state.status === "signedOut" && state.signingIn && " signing in"}
      </p>
      {state.status === "signedIn" && (
        <p>{state.canWrite ? "may write" : "may only read"}</p>
      )}
      <button type="button" onClick={signIn}>
        in
      </button>
      <button type="button" onClick={signOut}>
        out
      </button>
    </>
  );
}

async function renderProvider() {
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await act(async () => {});
}

async function signedInProvider() {
  await renderProvider();
  act(() => manager.handlers.loaded?.(USER));
}

const userWithRole = (role: string) => ({
  ...USER,
  access_token: fakeToken({ realm_access: { roles: [role] } }),
});

describe("AuthProvider", () => {
  it("is signed out when nobody has signed in", async () => {
    await renderProvider();

    expect(screen.getByText("signedOut")).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it("is signed in once the library has a user, and keeps the token", async () => {
    await signedInProvider();

    expect(screen.getByText("signedIn as writer-demo")).toBeInTheDocument();
    expect(getAccessToken()).toBe("not-a-real-token");
  });

  it("leaves for Keycloak to sign in", async () => {
    await renderProvider();

    await userEvent.click(screen.getByRole("button", { name: "in" }));

    expect(manager.signinRedirect).toHaveBeenCalledTimes(1);
  });

  it("says that it is signing in until the page leaves", async () => {
    manager.signinRedirect.mockReturnValue(new Promise(() => {}));
    await renderProvider();

    await userEvent.click(screen.getByRole("button", { name: "in" }));

    expect(screen.getByText("signedOut signing in")).toBeInTheDocument();
  });

  // The library's promise resolves when the browser comes back with Back.
  it("offers to sign in again when the browser comes back", async () => {
    manager.signinRedirect.mockResolvedValue(undefined);
    await renderProvider();

    await userEvent.click(screen.getByRole("button", { name: "in" }));

    expect(screen.getByText("signedOut")).toBeInTheDocument();
  });

  it("says that the sign-in service cannot be reached", async () => {
    manager.signinRedirect.mockRejectedValue(new Error("Failed to fetch"));
    await renderProvider();

    await userEvent.click(screen.getByRole("button", { name: "in" }));

    expect(screen.getByText("signedOut unreachable")).toBeInTheDocument();
  });

  it("forgets the token when the user is unloaded", async () => {
    await signedInProvider();
    expect(getAccessToken()).toBe("not-a-real-token");

    act(() => manager.handlers.unloaded?.());

    expect(screen.getByText("signedOut")).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it("forgets the token when it expires without being renewed", async () => {
    await signedInProvider();

    act(() => manager.handlers.expired?.());

    expect(screen.getByText("signedOut expired")).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it("signs out at Keycloak too", async () => {
    await signedInProvider();

    await userEvent.click(screen.getByRole("button", { name: "out" }));

    expect(manager.signoutRedirect).toHaveBeenCalledTimes(1);
    expect(manager.removeUser).not.toHaveBeenCalled();
  });

  it("signs out locally when Keycloak cannot be reached", async () => {
    manager.signoutRedirect.mockRejectedValue(new Error("Failed to fetch"));
    await signedInProvider();

    await userEvent.click(screen.getByRole("button", { name: "out" }));

    expect(manager.removeUser).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["writer", "may write"],
    ["reader", "may only read"],
  ])("reads the role of the token: %s", async (role, expected) => {
    await renderProvider();

    act(() => manager.handlers.loaded?.(userWithRole(role)));

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it("follows the role of a renewed token", async () => {
    await renderProvider();
    act(() => manager.handlers.loaded?.(userWithRole("writer")));
    expect(screen.getByText("may write")).toBeInTheDocument();

    act(() => manager.handlers.loaded?.(userWithRole("reader")));

    expect(screen.getByText("may only read")).toBeInTheDocument();
  });
});
