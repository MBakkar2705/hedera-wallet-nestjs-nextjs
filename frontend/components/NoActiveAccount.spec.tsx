import { render, screen } from "@testing-library/react";
import { NoActiveAccount } from "./NoActiveAccount";

describe("NoActiveAccount", () => {
  it("says that there is no active account", () => {
    render(<NoActiveAccount />);

    expect(screen.getByText(/No active account/)).toBeInTheDocument();
  });

  it("links to the Accounts page", () => {
    render(<NoActiveAccount />);

    const link = screen.getByRole("link", {
      name: "Choose one on the Accounts page",
    });

    expect(link).toHaveAttribute("href", "/accounts");
  });

  it("is not an alert", () => {
    render(<NoActiveAccount />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
