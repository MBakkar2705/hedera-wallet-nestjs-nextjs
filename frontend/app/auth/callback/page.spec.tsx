import { StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import { useRouter } from "next/navigation";
import { getUserManager } from "@/lib/user-manager";
import CallbackPage from "./page";

jest.mock("@/lib/user-manager", () => ({ getUserManager: jest.fn() }));
jest.mock("next/navigation", () => ({ useRouter: jest.fn() }));

const replace = jest.fn();
const signinRedirectCallback = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  signinRedirectCallback.mockResolvedValue({});
  jest.mocked(useRouter).mockReturnValue({ replace } as never);
  jest
    .mocked(getUserManager)
    .mockReturnValue({ signinRedirectCallback } as never);
});

describe("CallbackPage", () => {
  it("finishes the sign-in and goes to the home page", async () => {
    render(<CallbackPage />);

    await screen.findByText("Signing in…");
    expect(signinRedirectCallback).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("says that the sign-in failed", async () => {
    signinRedirectCallback.mockRejectedValue(new Error("no state"));

    render(<CallbackPage />);

    expect(await screen.findByText("The sign-in failed.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to the home page" }),
    ).toHaveAttribute("href", "/");
    expect(replace).not.toHaveBeenCalled();
  });

  it("reads the answer of Keycloak once, also in strict mode", async () => {
    render(
      <StrictMode>
        <CallbackPage />
      </StrictMode>,
    );

    await screen.findByText("Signing in…");
    expect(signinRedirectCallback).toHaveBeenCalledTimes(1);
  });
});
