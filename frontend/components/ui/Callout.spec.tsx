import { render, screen } from "@testing-library/react";
import { Callout } from "./Callout";

describe("Callout", () => {
  it("shows its content", () => {
    render(
      <Callout>
        <p>Balance: 10</p>
      </Callout>,
    );

    expect(screen.getByText("Balance: 10")).toBeInTheDocument();
  });

  it("is an alert for an error", () => {
    render(<Callout tone="danger">Failed</Callout>);

    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
  });

  it.each(["info", "success"] as const)(
    "is not an alert for the tone %s",
    (tone) => {
      render(<Callout tone={tone}>Done</Callout>);

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    },
  );

  it("is not an alert when it has no tone", () => {
    render(<Callout>Done</Callout>);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
