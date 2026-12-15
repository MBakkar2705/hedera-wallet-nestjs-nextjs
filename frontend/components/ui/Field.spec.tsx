import { render, screen } from "@testing-library/react";
import { Field, Input, Textarea } from "./Field";

describe("Field", () => {
  it("lets an input be found by its label", () => {
    render(
      <Field label="Account ID">
        <Input placeholder="0.0.123456" />
      </Field>,
    );

    const input = screen.getByLabelText("Account ID");

    expect(input).toHaveAttribute("placeholder", "0.0.123456");
  });

  it("lets a textarea be found by its label", () => {
    render(
      <Field label="Message">
        <Textarea />
      </Field>,
    );

    const textarea = screen.getByLabelText("Message");

    expect(textarea.tagName).toBe("TEXTAREA");
  });

  it("shows the hint under the control", () => {
    render(
      <Field label="Amount" hint="At least 1">
        <Input />
      </Field>,
    );

    expect(screen.getByText("At least 1")).toBeInTheDocument();
    expect(screen.getByLabelText(/Amount/)).toBeInTheDocument();
  });

  it("passes the props to the input", () => {
    render(
      <Field label="Name">
        <Input defaultValue="Gold" className="extra" />
      </Field>,
    );

    const input = screen.getByLabelText("Name");

    expect(input).toHaveValue("Gold");
    expect(input).toHaveClass("extra");
  });
});
