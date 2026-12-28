import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth, type AuthState } from "@/lib/auth";
import { AuthControls } from "./AuthControls";

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));

const signIn = jest.fn();
const signOut = jest.fn();

function renderControls(state: AuthState) {
  jest.mocked(useAuth).mockReturnValue({ state, signIn, signOut });
  return render(<AuthControls />);
}

beforeEach(() => jest.clearAllMocks());

describe("AuthControls", () => {
  it("offers to sign in", async () => {
    renderControls({ status: "signedOut" });

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("shows that the sign-in is on its way", () => {
    renderControls({ status: "signedOut", signingIn: true });

    expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled();
  });

  it("shows who is signed in and offers to sign out", async () => {
    renderControls({
      status: "signedIn",
      userName: "writer-demo",
      canWrite: true,
    });

    expect(screen.getByText("writer-demo")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));

    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("shows nothing while the sign-in is being read", () => {
    const { container } = renderControls({ status: "loading" });

    expect(container).toBeEmptyDOMElement();
  });
});
