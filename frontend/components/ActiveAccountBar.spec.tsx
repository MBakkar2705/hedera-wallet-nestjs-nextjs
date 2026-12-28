import { useEffect } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ActiveAccountProvider,
  useActiveAccount,
  type ActiveAccount,
} from "@/lib/active-account";
import { useAuth } from "@/lib/auth";
import { signedInAs } from "@/lib/test-utils";
import { ActiveAccountBar } from "./ActiveAccountBar";

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));

beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(true)));

const ACCOUNT: ActiveAccount = {
  accountId: "0.0.5",
  privateKey: "not-a-real-private-key",
};

// Activates an account as soon as it is shown.
function Activate({ account }: { account: ActiveAccount }) {
  const { activate } = useActiveAccount();
  useEffect(() => {
    activate(account);
  }, [activate, account]);
  return null;
}

function renderBar(account?: ActiveAccount) {
  return render(
    <ActiveAccountProvider>
      {account && <Activate account={account} />}
      <ActiveAccountBar />
    </ActiveAccountProvider>,
  );
}

describe("ActiveAccountBar", () => {
  it("links to the Accounts page when there is no active account", () => {
    renderBar();

    const link = screen.getByRole("link", { name: "No active account" });

    expect(link).toHaveAttribute("href", "/accounts");
    expect(
      screen.queryByRole("button", { name: "Forget" }),
    ).not.toBeInTheDocument();
  });

  it("shows the active account and a Forget button", () => {
    renderBar(ACCOUNT);

    expect(screen.getByText("Active account")).toBeInTheDocument();
    expect(screen.getByText("0.0.5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Forget" })).toBeInTheDocument();
    expect(screen.queryByText("No active account")).not.toBeInTheDocument();
  });

  it("never shows the private key", () => {
    renderBar(ACCOUNT);

    expect(document.body.innerHTML).not.toContain(ACCOUNT.privateKey);
  });

  it("forgets the account when Forget is clicked", async () => {
    const user = userEvent.setup();
    renderBar(ACCOUNT);

    await user.click(screen.getByRole("button", { name: "Forget" }));

    const link = screen.getByRole("link", { name: "No active account" });
    expect(link).toBeInTheDocument();
    expect(screen.queryByText("0.0.5")).not.toBeInTheDocument();
  });

  it("shows nothing to a reader, who has no account to choose", () => {
    jest.mocked(useAuth).mockReturnValue(signedInAs(false));

    const { container } = renderBar();

    expect(container).toBeEmptyDOMElement();
  });
});
