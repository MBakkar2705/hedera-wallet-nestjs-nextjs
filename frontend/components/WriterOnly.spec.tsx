import { render, screen } from "@testing-library/react";
import { useAuth } from "@/lib/auth";
import { signedInAs } from "@/lib/test-utils";
import { WriterOnly } from "./WriterOnly";

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));

function renderForm(canWrite: boolean) {
  jest.mocked(useAuth).mockReturnValue(signedInAs(canWrite));
  return render(
    <WriterOnly>
      <p>form</p>
    </WriterOnly>,
  );
}

describe("WriterOnly", () => {
  it("shows the form to a writer", () => {
    renderForm(true);

    expect(screen.getByText("form")).toBeInTheDocument();
  });

  it("shows a message to a reader instead of the form", () => {
    renderForm(false);

    expect(screen.queryByText("form")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Your account can only read. This action needs the writer role.",
      ),
    ).toBeInTheDocument();
  });
});
