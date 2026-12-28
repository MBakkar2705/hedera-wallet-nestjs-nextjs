import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { transferHbar, type TransferHbarResult } from "@/lib/transfer";
import {
  deferred,
  fill,
  renderWithAccount,
  TEST_ACCOUNT,
  watchLeaks,
  type User,
  signedInAs,
  getPanel,
} from "@/lib/test-utils";
import TransferPage from "./page";

jest.mock("@/lib/transfer", () => ({ transferHbar: jest.fn() }));

const transferHbarMock = jest.mocked(transferHbar);

const RECIPIENT_ERROR = "Enter a recipient account ID like 0.0.123456.";
const AMOUNT_ERROR = "Enter an amount greater than or equal to 1.";
const INVALID_RECIPIENTS = ["", "abc", "0.0", "0.0.abc", "0.0.1.2", "0.0.-5"];
const INVALID_AMOUNTS = ["", "   ", "abc", "0", "0.99", "-3", "Infinity"];

const RESULT: TransferHbarResult = {
  status: "SUCCESS",
  transactionId: "0.0.5@1700000000.000000001",
  from: "0.0.5",
  to: "0.0.7",
  amount: "1 HBAR",
  value: 1,
  unit: "HBAR",
};

function renderPage() {
  return renderWithAccount(<TransferPage />, TEST_ACCOUNT);
}

// Fills the form and clicks Send. The amount keeps its default value of 1
// when none is given.
async function send(user: User, recipient: string, amount?: string) {
  await fill(user, screen.getByLabelText("Recipient account ID"), recipient);
  if (amount !== undefined) {
    await fill(
      user,
      screen.getByLabelText("Amount (HBAR, at least 1)"),
      amount,
    );
  }
  await user.click(screen.getByRole("button", { name: "Send" }));
}

afterEach(() => {
  jest.resetAllMocks();
  jest.restoreAllMocks();
});

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));
const READ_ONLY =
  "Your account can only read. This action needs the writer role.";

// The forms are tested as a writer sees them. What a reader sees is at the end.
beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(true)));

describe("TransferPage", () => {
  it("shows the title of the page", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Transfer HBAR" }),
    ).toBeInTheDocument();
  });

  describe("without an active account", () => {
    it("points to the Accounts page and shows no form", () => {
      renderWithAccount(<TransferPage />);

      const link = screen.getByRole("link", {
        name: "Choose one on the Accounts page",
      });
      expect(link).toHaveAttribute("href", "/accounts");
      expect(
        screen.queryByLabelText("Recipient account ID"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Send" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("with an active account", () => {
    it("shows the account and a form with an amount of 1", () => {
      renderPage();

      const from = screen.getByText("0.0.5").parentElement;
      const recipient = screen.getByLabelText("Recipient account ID");
      const amount = screen.getByLabelText("Amount (HBAR, at least 1)");
      expect(from).toHaveTextContent("From account: 0.0.5");
      expect(recipient).toHaveValue("");
      expect(amount).toHaveValue("1");
    });

    it("never shows the private key", () => {
      renderPage();

      expect(document.body.innerHTML).not.toContain(TEST_ACCOUNT.privateKey);
    });

    it.each(INVALID_RECIPIENTS)("refuses the recipient %j", async (id) => {
      const user = userEvent.setup();
      renderPage();

      await send(user, id);

      expect(screen.getByRole("alert")).toHaveTextContent(RECIPIENT_ERROR);
      expect(transferHbarMock).not.toHaveBeenCalled();
    });

    it.each(INVALID_AMOUNTS)("refuses the amount %j", async (amount) => {
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7", amount);

      expect(screen.getByRole("alert")).toHaveTextContent(AMOUNT_ERROR);
      expect(transferHbarMock).not.toHaveBeenCalled();
    });

    it("checks the recipient before the amount", async () => {
      const user = userEvent.setup();
      renderPage();

      await send(user, "abc", "0");

      expect(screen.getByRole("alert")).toHaveTextContent(RECIPIENT_ERROR);
    });

    it("sends the default amount of 1 HBAR as a number", async () => {
      transferHbarMock.mockResolvedValue(RESULT);
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");

      expect(transferHbarMock).toHaveBeenCalledTimes(1);
      expect(transferHbarMock).toHaveBeenCalledWith({
        fromAccountId: "0.0.5",
        fromPrivateKey: TEST_ACCOUNT.privateKey,
        toAccountId: "0.0.7",
        amount: 1,
      });
      await screen.findByText("Status: SUCCESS");
    });

    it("sends a decimal amount and a recipient without spaces", async () => {
      transferHbarMock.mockResolvedValue(RESULT);
      const user = userEvent.setup();
      renderPage();

      await send(user, " 0.0.7 ", "2.5");

      expect(transferHbarMock).toHaveBeenCalledWith({
        fromAccountId: "0.0.5",
        fromPrivateKey: TEST_ACCOUNT.privateKey,
        toAccountId: "0.0.7",
        amount: 2.5,
      });
      await screen.findByText("Status: SUCCESS");
    });

    it("shows the result of the transfer", async () => {
      transferHbarMock.mockResolvedValue(RESULT);
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");

      expect(await screen.findByText("Status: SUCCESS")).toBeInTheDocument();
      expect(
        screen.getByText("1 HBAR sent from 0.0.5 to 0.0.7"),
      ).toBeInTheDocument();
      expect(screen.getByText("Transaction ID")).toBeInTheDocument();
      expect(screen.getByText(RESULT.transactionId)).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("keeps the key out of the storages and the console", async () => {
      transferHbarMock.mockResolvedValue(RESULT);
      const leaks = watchLeaks();
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");
      await screen.findByText("Status: SUCCESS");

      leaks.expectNoLeak(TEST_ACCOUNT.privateKey);
    });

    it("disables the button while the transfer is sent", async () => {
      const request = deferred<TransferHbarResult>();
      transferHbarMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");

      expect(screen.getByRole("button", { name: "Sending..." })).toBeDisabled();

      await act(async () => {
        request.resolve(RESULT);
      });

      expect(await screen.findByRole("button", { name: "Send" })).toBeEnabled();
    });

    it("shows the error of the backend and no result", async () => {
      transferHbarMock.mockRejectedValue(
        new ApiError(400, "Insufficient balance."),
      );
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Insufficient balance.",
      );
      expect(screen.queryByText("Status: SUCCESS")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
    });

    it("hides the previous error when a new transfer succeeds", async () => {
      transferHbarMock.mockRejectedValueOnce(new ApiError(400, "Too bad."));
      transferHbarMock.mockResolvedValueOnce(RESULT);
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");
      await screen.findByRole("alert");
      await user.click(screen.getByRole("button", { name: "Send" }));

      expect(await screen.findByText("Status: SUCCESS")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("hides the previous result when a new transfer fails", async () => {
      transferHbarMock.mockResolvedValueOnce(RESULT);
      transferHbarMock.mockRejectedValueOnce(new ApiError(400, "Too bad."));
      const user = userEvent.setup();
      renderPage();

      await send(user, "0.0.7");
      await screen.findByText("Status: SUCCESS");
      await user.click(screen.getByRole("button", { name: "Send" }));

      expect(await screen.findByRole("alert")).toHaveTextContent("Too bad.");
      expect(screen.queryByText("Status: SUCCESS")).not.toBeInTheDocument();
    });
  });

  describe("for a reader", () => {
    beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(false)));

    it("shows a message instead of the form", () => {
      renderWithAccount(<TransferPage />);

      const panel = within(getPanel("Send HBAR"));
      expect(panel.getByText(READ_ONLY)).toBeInTheDocument();
      expect(panel.queryByRole("button")).not.toBeInTheDocument();
      expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
      expect(panel.queryByRole("link")).not.toBeInTheDocument();
    });
  });
});
