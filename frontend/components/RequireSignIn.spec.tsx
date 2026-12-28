import { useEffect } from "react";
import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { ActiveAccountProvider, useActiveAccount } from "@/lib/active-account";
import { useAuth, type AuthState } from "@/lib/auth";
import { TEST_ACCOUNT } from "@/lib/test-utils";
import { RequireSignIn } from "./RequireSignIn";

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));
jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));

// Stands for the content of a page: a page calls the API when it is shown.
const shown = jest.fn();
function Content() {
  useEffect(() => {
    shown();
  }, []);
  return <p>content</p>;
}

// Activates an account once, and shows the one that is active.
function Account() {
  const { account, activate } = useActiveAccount();
  useEffect(() => {
    activate(TEST_ACCOUNT);
  }, [activate]);
  return <p>{account ? `active ${account.accountId}` : "no account"}</p>;
}

function setAuth(state: AuthState) {
  jest.mocked(useAuth).mockReturnValue({
    state,
    signIn: jest.fn(),
    signOut: jest.fn(),
  });
}

function page(path: string) {
  jest.mocked(usePathname).mockReturnValue(path);
  return (
    <ActiveAccountProvider>
      <Account />
      <RequireSignIn>
        <Content />
      </RequireSignIn>
    </ActiveAccountProvider>
  );
}

beforeEach(() => jest.clearAllMocks());

describe("RequireSignIn", () => {
  it.each(["/", "/auth/callback"])("shows %s to everybody", (path) => {
    setAuth({ status: "signedOut" });

    render(page(path));

    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it.each(["/accounts", "/transfer", "/tokens", "/topics"])(
    "does not show %s to a visitor who is not signed in",
    (path) => {
      setAuth({ status: "signedOut" });

      render(page(path));

      expect(
        screen.getByText("Sign in to use the wallet."),
      ).toBeInTheDocument();
      expect(shown).not.toHaveBeenCalled();
    },
  );

  it("shows the page to a user who is signed in", () => {
    setAuth({ status: "signedIn", userName: "reader-demo", canWrite: false });

    render(page("/tokens"));

    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("shows neither the page nor the invitation while loading", () => {
    setAuth({ status: "loading" });

    render(page("/tokens"));

    expect(screen.queryByText("content")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Sign in to use the wallet."),
    ).not.toBeInTheDocument();
  });

  it("says that the session has ended", () => {
    setAuth({ status: "signedOut", reason: "expired" });

    render(page("/tokens"));

    expect(
      screen.getByText("Your session has ended. Sign in again."),
    ).toBeInTheDocument();
  });

  it("says that the sign-in service cannot be reached", () => {
    setAuth({ status: "signedOut", reason: "unreachable" });

    render(page("/tokens"));

    expect(
      screen.getByText("The sign-in service cannot be reached."),
    ).toBeInTheDocument();
  });

  it.each([
    ["expired", "Your session has ended. Sign in again."],
    ["unreachable", "The sign-in service cannot be reached."],
  ] as const)("says it on the home page too (%s)", (reason, message) => {
    setAuth({ status: "signedOut", reason });

    render(page("/"));

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("forgets the active account when the user is signed out", () => {
    setAuth({ status: "signedIn", userName: "writer-demo", canWrite: true });
    const { rerender } = render(page("/tokens"));
    expect(screen.getByText("active 0.0.5")).toBeInTheDocument();

    setAuth({ status: "signedOut" });
    rerender(page("/tokens"));

    expect(screen.getByText("no account")).toBeInTheDocument();
  });
});
