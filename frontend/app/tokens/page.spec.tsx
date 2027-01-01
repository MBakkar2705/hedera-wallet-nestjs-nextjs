import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { getAccount, type AccountInfo } from "@/lib/accounts";
import type { ActiveAccount } from "@/lib/active-account";
import {
  associateToken,
  createToken,
  listTokens,
  transferToken,
  type AssociateTokenResult,
  type CreatedToken,
  type TokenListItem,
  type TokenListPage,
  type TransferTokenResult,
} from "@/lib/tokens";
import {
  deferred,
  fill,
  getPanel,
  renderWithAccount,
  TEST_ACCOUNT,
  watchLeaks,
  type User,
  signedInAs,
} from "@/lib/test-utils";
import TokensPage from "./page";

jest.mock("@/lib/accounts", () => ({
  ...jest.requireActual("@/lib/accounts"),
  getAccount: jest.fn(),
}));
jest.mock("@/lib/tokens", () => ({
  ...jest.requireActual("@/lib/tokens"),
  associateToken: jest.fn(),
  createToken: jest.fn(),
  listTokens: jest.fn(),
  transferToken: jest.fn(),
}));

const getAccountMock = jest.mocked(getAccount);
const associateTokenMock = jest.mocked(associateToken);
const createTokenMock = jest.mocked(createToken);
const listTokensMock = jest.mocked(listTokens);
const transferTokenMock = jest.mocked(transferToken);

const NAME_SYMBOL_ERROR = "Enter a name and a symbol.";
const SUPPLY_ERROR = "Enter a whole number of tokens, at least 1.";
const TOKEN_ERROR = "Enter a token ID like 0.0.123456.";
const RECIPIENT_ERROR = "Enter a recipient account ID like 0.0.123456.";
const UNITS_ERROR = "Enter a whole amount, at least 1.";

const BLANK_FIELDS: [string, string][] = [
  ["", "MTK"],
  ["My Token", ""],
  ["   ", "MTK"],
  ["My Token", "   "],
];
const INVALID_SUPPLIES = ["", "   ", "abc", "0", "-5", "1.5", "Infinity"];
const INVALID_IDS = ["", "abc", "0.0", "0.0.abc", "0.0.1.2"];
const INVALID_UNITS = ["", "   ", "abc", "0", "-1", "1.5"];

// What the form of the transfer says under the amount for a token of 2
// decimals, in the account that holds it.
const HINT_BASE = "This token has 2 decimals: 1 token = 100 units.";
const HINT_UNKNOWN = /^The decimals of this token are unknown/;

function hintFor(units: string, value: string) {
  return `${HINT_BASE} If you send ${units}, it corresponds to ${value} MTK.`;
}

const TOKEN_A: TokenListItem = {
  tokenId: "0.0.1001",
  name: "Alpha",
  symbol: "ALP",
  initialSupply: 1000,
  createdAt: "2026-12-01T10:00:00.000Z",
};

const TOKEN_B: TokenListItem = {
  tokenId: "0.0.1002",
  name: "Beta",
  symbol: "BET",
  initialSupply: 500,
  createdAt: "2026-12-01T09:00:00.000Z",
};

const CREATED: CreatedToken = {
  tokenId: "0.0.2000",
  name: "My Token",
  symbol: "MTK",
  initialSupply: 500,
};

const ASSOCIATED: AssociateTokenResult = {
  status: "SUCCESS",
  accountId: "0.0.5",
  tokenId: "0.0.3000",
};

const TRANSFERRED: TransferTokenResult = {
  status: "SUCCESS",
  transactionId: "0.0.5@1700000000.000000001",
  from: "0.0.5",
  to: "0.0.7",
  tokenId: "0.0.3000",
  amount: 150,
};

// The active account holds the token 0.0.3000, which has 2 decimals.
const INFO: AccountInfo = {
  accountId: "0.0.5",
  hbarBalance: "10 HBAR",
  tokenAssociations: ["0.0.3000"],
  balance: { hbar: "10", tinybars: "1000000000" },
  tokens: [
    {
      tokenId: "0.0.3000",
      symbol: "MTK",
      balance: "500",
      decimals: 2,
      amount: "5.00",
    },
  ],
  key: null,
};

function pageOf(
  items: TokenListItem[],
  page: number,
  total: number,
): TokenListPage {
  return { items, page, limit: 10, total };
}

// Three pages of tokens: the token A on the first one, the token B on the
// others.
function listThreePages() {
  listTokensMock.mockImplementation(async (page) => {
    return pageOf([page === 1 ? TOKEN_A : TOKEN_B], page, 25);
  });
}

// The loading of the list and of the tokens of the account ends inside act.
async function renderPage(account?: ActiveAccount) {
  await act(async () => {
    renderWithAccount(<TokensPage />, account);
  });
}

const createPanel = () => within(getPanel("Create a token"));
const listPanel = () => within(getPanel("Tokens created here"));
const associatePanel = () => within(getPanel("Associate the active account"));
const transferPanel = () => within(getPanel("Transfer tokens"));
const operatorPanel = () => within(getPanel("Send the operator's tokens"));

// The supply keeps its default value of 1000 when none is given.
async function create(
  user: User,
  name: string,
  symbol: string,
  supply?: string,
) {
  await fill(user, createPanel().getByLabelText("Name"), name);
  await fill(user, createPanel().getByLabelText("Symbol"), symbol);
  if (supply !== undefined) {
    await fill(user, createPanel().getByLabelText(/^Initial supply/), supply);
  }
  await user.click(createPanel().getByRole("button", { name: "Create token" }));
}

async function associate(user: User, tokenId: string) {
  await fill(user, associatePanel().getByLabelText("Token ID"), tokenId);
  await user.click(associatePanel().getByRole("button", { name: "Associate" }));
}

// The amount keeps its default value of 1 when none is given.
async function transfer(
  user: User,
  recipient: string,
  tokenId: string,
  units?: string,
) {
  const panel = transferPanel();
  await fill(user, panel.getByLabelText("Recipient account ID"), recipient);
  await fill(user, panel.getByLabelText("Token ID"), tokenId);
  if (units !== undefined) {
    await fill(user, panel.getByLabelText(/^Amount in units/), units);
  }
  await user.click(panel.getByRole("button", { name: "Send" }));
}

async function sendFromOperator(
  user: User,
  recipient: string,
  tokenId: string,
  units: string,
) {
  const panel = operatorPanel();
  await fill(user, panel.getByLabelText("Recipient account ID"), recipient);
  await fill(user, panel.getByLabelText("Token ID"), tokenId);
  await fill(user, panel.getByLabelText(/^Amount/), units);
  await user.click(panel.getByRole("button", { name: "Send" }));
}

beforeEach(() => {
  listTokensMock.mockResolvedValue(pageOf([TOKEN_A, TOKEN_B], 1, 2));
  getAccountMock.mockResolvedValue(INFO);
});

afterEach(() => {
  jest.resetAllMocks();
  jest.restoreAllMocks();
});

jest.mock("@/lib/auth", () => ({ useAuth: jest.fn() }));
const READ_ONLY =
  "Your account can only read. This action needs the writer role.";

// The forms are tested as a writer sees them. What a reader sees is at the end.
beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(true)));

describe("TokensPage", () => {
  it("shows the title and the five panels", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Tokens" }),
    ).toBeInTheDocument();
    expect(getPanel("Create a token")).toBeInTheDocument();
    expect(getPanel("Tokens created here")).toBeInTheDocument();
    expect(getPanel("Associate the active account")).toBeInTheDocument();
    expect(getPanel("Transfer tokens")).toBeInTheDocument();
    expect(getPanel("Send the operator's tokens")).toBeInTheDocument();
  });

  describe("the tokens created here", () => {
    it("asks for the first page of 10 tokens", async () => {
      await renderPage();

      expect(listTokensMock).toHaveBeenCalledTimes(1);
      expect(listTokensMock).toHaveBeenCalledWith(1, 10);
    });

    it("shows Loading... until the list arrives", async () => {
      const request = deferred<TokenListPage>();
      listTokensMock.mockReturnValue(request.promise);

      await renderPage();

      expect(listPanel().getByText("Loading...")).toBeInTheDocument();

      await act(async () => {
        request.resolve(pageOf([TOKEN_A], 1, 1));
      });

      expect(listPanel().queryByText("Loading...")).not.toBeInTheDocument();
      expect(listPanel().getByText("ALP")).toBeInTheDocument();
    });

    it("shows each token and the page", async () => {
      await renderPage();

      for (const token of [TOKEN_A, TOKEN_B]) {
        expect(listPanel().getByText(token.symbol)).toBeInTheDocument();
        expect(listPanel().getByText(token.name)).toBeInTheDocument();
        expect(listPanel().getByText(token.tokenId)).toBeInTheDocument();
        expect(
          listPanel().getByText(String(token.initialSupply)),
        ).toBeInTheDocument();
      }
      expect(listPanel().getAllByText("initial supply")).toHaveLength(2);
      expect(listPanel().getByText("Page 1 of 1 (2 tokens)")).toBeVisible();
    });

    it("says so when no token has been created", async () => {
      listTokensMock.mockResolvedValue(pageOf([], 1, 0));

      await renderPage();

      expect(
        listPanel().getByText(
          "No token has been created through this backend yet.",
        ),
      ).toBeInTheDocument();
      expect(
        listPanel().queryByRole("button", { name: "Next" }),
      ).not.toBeInTheDocument();
    });

    it("shows the error of the backend instead of Loading...", async () => {
      listTokensMock.mockRejectedValue(new ApiError(500, "Server error."));

      await renderPage();

      expect(listPanel().getByRole("alert")).toHaveTextContent("Server error.");
      expect(listPanel().queryByText("Loading...")).not.toBeInTheDocument();
    });

    it("disables Previous and Next when there is one page", async () => {
      await renderPage();

      const previous = listPanel().getByRole("button", { name: "Previous" });
      const next = listPanel().getByRole("button", { name: "Next" });
      expect(previous).toBeDisabled();
      expect(next).toBeDisabled();
    });

    it("moves to the next page and back", async () => {
      listThreePages();
      const user = userEvent.setup();
      await renderPage();
      const previous = () =>
        listPanel().getByRole("button", { name: "Previous" });
      const next = () => listPanel().getByRole("button", { name: "Next" });
      expect(previous()).toBeDisabled();
      expect(next()).toBeEnabled();

      await user.click(next());

      expect(
        await listPanel().findByText("Page 2 of 3 (25 tokens)"),
      ).toBeInTheDocument();
      expect(listTokensMock).toHaveBeenLastCalledWith(2, 10);
      expect(listPanel().getByText("BET")).toBeInTheDocument();
      expect(listPanel().queryByText("ALP")).not.toBeInTheDocument();
      expect(previous()).toBeEnabled();

      await user.click(previous());

      expect(
        await listPanel().findByText("Page 1 of 3 (25 tokens)"),
      ).toBeInTheDocument();
      expect(listTokensMock).toHaveBeenLastCalledWith(1, 10);
      expect(listPanel().getByText("ALP")).toBeInTheDocument();
    });

    it("disables Next on the last page", async () => {
      listThreePages();
      const user = userEvent.setup();
      await renderPage();
      const next = () => listPanel().getByRole("button", { name: "Next" });

      await user.click(next());
      await listPanel().findByText("Page 2 of 3 (25 tokens)");
      await user.click(next());

      expect(
        await listPanel().findByText("Page 3 of 3 (25 tokens)"),
      ).toBeInTheDocument();
      expect(next()).toBeDisabled();
    });
  });

  describe("create a token", () => {
    it.each(BLANK_FIELDS)("refuses %j and %j", async (name, symbol) => {
      const user = userEvent.setup();
      await renderPage();

      await create(user, name, symbol);

      expect(createPanel().getByRole("alert")).toHaveTextContent(
        NAME_SYMBOL_ERROR,
      );
      expect(createTokenMock).not.toHaveBeenCalled();
    });

    it.each(INVALID_SUPPLIES)("refuses the supply %j", async (supply) => {
      const user = userEvent.setup();
      await renderPage();

      await create(user, "My Token", "MTK", supply);

      expect(createPanel().getByRole("alert")).toHaveTextContent(SUPPLY_ERROR);
      expect(createTokenMock).not.toHaveBeenCalled();
    });

    it("checks the name and the symbol before the supply", async () => {
      const user = userEvent.setup();
      await renderPage();

      await create(user, "", "MTK", "0");

      expect(createPanel().getByRole("alert")).toHaveTextContent(
        NAME_SYMBOL_ERROR,
      );
    });

    it("sends the name and the symbol without their spaces", async () => {
      createTokenMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      await renderPage();

      await create(user, "  My Token  ", " MTK ", "500");

      expect(createTokenMock).toHaveBeenCalledWith({
        name: "My Token",
        symbol: "MTK",
        initialSupply: 500,
      });
      await createPanel().findByText(/created:/);
    });

    it("sends the default supply of 1000 as a number", async () => {
      createTokenMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      await renderPage();

      await create(user, "My Token", "MTK");

      expect(createTokenMock).toHaveBeenCalledWith({
        name: "My Token",
        symbol: "MTK",
        initialSupply: 1000,
      });
      await createPanel().findByText(/created:/);
    });

    it("shows the new token", async () => {
      createTokenMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      await renderPage();

      await create(user, "My Token", "MTK", "500");

      expect(await createPanel().findByText(/created:/)).toHaveTextContent(
        "Token 0.0.2000 created: My Token (MTK), supply 500.",
      );
      expect(createPanel().getByText("Token ID")).toBeInTheDocument();
      expect(
        createPanel().getByText("0.0.2000", { selector: "code" }),
      ).toBeInTheDocument();
    });

    it("fills the token ID of the three other forms", async () => {
      createTokenMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await create(user, "My Token", "MTK", "500");
      await createPanel().findByText(/created:/);

      const associateField = associatePanel().getByLabelText("Token ID");
      const transferField = transferPanel().getByLabelText("Token ID");
      expect(associateField).toHaveValue("0.0.2000");
      expect(transferField).toHaveValue("0.0.2000");
      const operatorField = operatorPanel().getByLabelText("Token ID");
      expect(operatorField).toHaveValue("0.0.2000");
    });

    it("loads the list again and shows its first page", async () => {
      createTokenMock.mockResolvedValue(CREATED);
      listThreePages();
      const user = userEvent.setup();
      await renderPage();
      await user.click(listPanel().getByRole("button", { name: "Next" }));
      await listPanel().findByText("Page 2 of 3 (25 tokens)");

      await create(user, "My Token", "MTK", "500");

      expect(
        await listPanel().findByText("Page 1 of 3 (25 tokens)"),
      ).toBeInTheDocument();
      expect(listTokensMock).toHaveBeenLastCalledWith(1, 10);
    });

    it("disables the button while the token is created", async () => {
      const request = deferred<CreatedToken>();
      createTokenMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      await renderPage();

      await create(user, "My Token", "MTK");

      expect(
        createPanel().getByRole("button", { name: "Creating..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(CREATED);
      });

      expect(
        await createPanel().findByRole("button", { name: "Create token" }),
      ).toBeEnabled();
    });

    it("shows the error of the backend and no token", async () => {
      createTokenMock.mockRejectedValue(new ApiError(500, "Hedera is down."));
      const user = userEvent.setup();
      await renderPage();

      await create(user, "My Token", "MTK");

      expect(await createPanel().findByRole("alert")).toHaveTextContent(
        "Hedera is down.",
      );
      expect(createPanel().queryByText(/created:/)).not.toBeInTheDocument();
    });
  });

  describe("associate the active account", () => {
    it("points to the Accounts page without an active account", async () => {
      await renderPage();

      const link = associatePanel().getByRole("link", {
        name: "Choose one on the Accounts page",
      });
      expect(link).toHaveAttribute("href", "/accounts");
      expect(
        associatePanel().queryByRole("button", { name: "Associate" }),
      ).not.toBeInTheDocument();
    });

    it("shows the account and a Token ID field", async () => {
      await renderPage(TEST_ACCOUNT);

      const account = associatePanel().getByText("0.0.5").parentElement;
      expect(account).toHaveTextContent("Account: 0.0.5");
      expect(associatePanel().getByLabelText("Token ID")).toHaveValue("");
    });

    it.each(INVALID_IDS)("refuses the token ID %j", async (id) => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await associate(user, id);

      expect(associatePanel().getByRole("alert")).toHaveTextContent(
        TOKEN_ERROR,
      );
      expect(associateTokenMock).not.toHaveBeenCalled();
    });

    it("sends the account, its key and the token ID", async () => {
      associateTokenMock.mockResolvedValue(ASSOCIATED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await associate(user, " 0.0.3000 ");

      expect(associateTokenMock).toHaveBeenCalledWith({
        accountId: "0.0.5",
        privateKey: TEST_ACCOUNT.privateKey,
        tokenId: "0.0.3000",
      });
      await associatePanel().findByText("Status: SUCCESS");
    });

    it("shows the result", async () => {
      associateTokenMock.mockResolvedValue(ASSOCIATED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await associate(user, "0.0.3000");

      expect(
        await associatePanel().findByText("Status: SUCCESS"),
      ).toBeInTheDocument();
      expect(
        associatePanel().getByText(
          "Account 0.0.5 associated with token 0.0.3000.",
        ),
      ).toBeInTheDocument();
    });

    it("loads the tokens of the account again", async () => {
      associateTokenMock.mockResolvedValue(ASSOCIATED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);
      expect(getAccountMock).toHaveBeenCalledTimes(1);

      await associate(user, "0.0.3000");

      await waitFor(() => expect(getAccountMock).toHaveBeenCalledTimes(2));
      expect(getAccountMock).toHaveBeenLastCalledWith("0.0.5");
    });

    it("keeps the key out of the storages and the console", async () => {
      associateTokenMock.mockResolvedValue(ASSOCIATED);
      const leaks = watchLeaks();
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await associate(user, "0.0.3000");
      await associatePanel().findByText("Status: SUCCESS");

      leaks.expectNoLeak(TEST_ACCOUNT.privateKey);
    });

    it("disables the button while the account is associated", async () => {
      const request = deferred<AssociateTokenResult>();
      associateTokenMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await associate(user, "0.0.3000");

      expect(
        associatePanel().getByRole("button", { name: "Associating..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(ASSOCIATED);
      });

      expect(
        await associatePanel().findByRole("button", { name: "Associate" }),
      ).toBeEnabled();
    });

    it("shows the error of the backend and no result", async () => {
      associateTokenMock.mockRejectedValue(
        new ApiError(400, "Token already associated."),
      );
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await associate(user, "0.0.3000");

      expect(await associatePanel().findByRole("alert")).toHaveTextContent(
        "Token already associated.",
      );
      expect(
        associatePanel().queryByText("Status: SUCCESS"),
      ).not.toBeInTheDocument();
    });
  });

  describe("transfer tokens", () => {
    it("points to the Accounts page without an active account", async () => {
      await renderPage();

      const link = transferPanel().getByRole("link", {
        name: "Choose one on the Accounts page",
      });
      expect(link).toHaveAttribute("href", "/accounts");
      expect(
        transferPanel().queryByRole("button", { name: "Send" }),
      ).not.toBeInTheDocument();
      expect(getAccountMock).not.toHaveBeenCalled();
    });

    it("shows the account and a form with an amount of 1", async () => {
      await renderPage(TEST_ACCOUNT);

      const from = transferPanel().getByText("0.0.5").parentElement;
      const amount = transferPanel().getByLabelText(/^Amount in units/);
      expect(from).toHaveTextContent("From account: 0.0.5");
      expect(amount).toHaveValue("1");
    });

    it("never shows the private key", async () => {
      await renderPage(TEST_ACCOUNT);

      expect(document.body.innerHTML).not.toContain(TEST_ACCOUNT.privateKey);
    });

    it.each(INVALID_IDS)("refuses the recipient %j", async (id) => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, id, "0.0.3000");

      expect(transferPanel().getByRole("alert")).toHaveTextContent(
        RECIPIENT_ERROR,
      );
      expect(transferTokenMock).not.toHaveBeenCalled();
    });

    it.each(INVALID_IDS)("refuses the token ID %j", async (id) => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "0.0.7", id);

      expect(transferPanel().getByRole("alert")).toHaveTextContent(TOKEN_ERROR);
      expect(transferTokenMock).not.toHaveBeenCalled();
    });

    it.each(INVALID_UNITS)("refuses the amount %j", async (units) => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "0.0.7", "0.0.3000", units);

      expect(transferPanel().getByRole("alert")).toHaveTextContent(UNITS_ERROR);
      expect(transferTokenMock).not.toHaveBeenCalled();
    });

    it("checks the recipient, then the token, then the amount", async () => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "abc", "abc", "0");
      expect(transferPanel().getByRole("alert")).toHaveTextContent(
        RECIPIENT_ERROR,
      );

      await transfer(user, "0.0.7", "abc", "0");
      expect(transferPanel().getByRole("alert")).toHaveTextContent(TOKEN_ERROR);
    });

    it("sends the amount in units, as a number", async () => {
      transferTokenMock.mockResolvedValue(TRANSFERRED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, " 0.0.7 ", " 0.0.3000 ", "150");

      expect(transferTokenMock).toHaveBeenCalledWith({
        fromAccountId: "0.0.5",
        fromPrivateKey: TEST_ACCOUNT.privateKey,
        toAccountId: "0.0.7",
        tokenId: "0.0.3000",
        amount: 150,
      });
      await transferPanel().findByText("Status: SUCCESS");
    });

    it("shows the result", async () => {
      transferTokenMock.mockResolvedValue(TRANSFERRED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "0.0.7", "0.0.3000", "150");

      expect(
        await transferPanel().findByText("Status: SUCCESS"),
      ).toBeInTheDocument();
      expect(
        transferPanel().getByText(
          "150 of token 0.0.3000 sent from 0.0.5 to 0.0.7",
        ),
      ).toBeInTheDocument();
      expect(transferPanel().getByText("Transaction ID")).toBeInTheDocument();
      expect(
        transferPanel().getByText(TRANSFERRED.transactionId),
      ).toBeInTheDocument();
    });

    it("loads the tokens of the account again", async () => {
      transferTokenMock.mockResolvedValue(TRANSFERRED);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);
      expect(getAccountMock).toHaveBeenCalledTimes(1);

      await transfer(user, "0.0.7", "0.0.3000", "150");

      await waitFor(() => expect(getAccountMock).toHaveBeenCalledTimes(2));
    });

    it("keeps the key out of the storages and the console", async () => {
      transferTokenMock.mockResolvedValue(TRANSFERRED);
      const leaks = watchLeaks();
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "0.0.7", "0.0.3000", "150");
      await transferPanel().findByText("Status: SUCCESS");

      leaks.expectNoLeak(TEST_ACCOUNT.privateKey);
    });

    it("disables the button while the tokens are sent", async () => {
      const request = deferred<TransferTokenResult>();
      transferTokenMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "0.0.7", "0.0.3000");

      expect(
        transferPanel().getByRole("button", { name: "Sending..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(TRANSFERRED);
      });

      expect(
        await transferPanel().findByRole("button", { name: "Send" }),
      ).toBeEnabled();
    });

    it("shows the error of the backend and no result", async () => {
      transferTokenMock.mockRejectedValue(
        new ApiError(400, "Token not associated."),
      );
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await transfer(user, "0.0.7", "0.0.3000");

      expect(await transferPanel().findByRole("alert")).toHaveTextContent(
        "Token not associated.",
      );
      expect(
        transferPanel().queryByText("Status: SUCCESS"),
      ).not.toBeInTheDocument();
    });
  });

  describe("send the operator's tokens", () => {
    it("sends no sender and no key, without an active account", async () => {
      transferTokenMock.mockResolvedValue(TRANSFERRED);
      const user = userEvent.setup();
      await renderPage();

      await sendFromOperator(user, " 0.0.7 ", " 0.0.3000 ", "150");

      expect(transferTokenMock).toHaveBeenCalledWith({
        toAccountId: "0.0.7",
        tokenId: "0.0.3000",
        amount: 150,
      });
      expect(
        await operatorPanel().findByText("Status: SUCCESS"),
      ).toBeInTheDocument();
    });

    it.each([
      ["abc", "0.0.3000", "1", RECIPIENT_ERROR],
      ["0.0.7", "abc", "1", TOKEN_ERROR],
      ["0.0.7", "0.0.3000", "1.5", UNITS_ERROR],
    ])("refuses %j, %j and %j", async (recipient, tokenId, units, error) => {
      const user = userEvent.setup();
      await renderPage();

      await sendFromOperator(user, recipient, tokenId, units);

      expect(operatorPanel().getByRole("alert")).toHaveTextContent(error);
      expect(transferTokenMock).not.toHaveBeenCalled();
    });

    it("shows the error of the backend and no result", async () => {
      transferTokenMock.mockRejectedValue(
        new ApiError(400, "Token not associated."),
      );
      const user = userEvent.setup();
      await renderPage();

      await sendFromOperator(user, "0.0.7", "0.0.3000", "1");

      expect(await operatorPanel().findByRole("alert")).toHaveTextContent(
        "Token not associated.",
      );
      expect(
        operatorPanel().queryByText("Status: SUCCESS"),
      ).not.toBeInTheDocument();
    });
  });

  describe("the hint under the amount of the transfer", () => {
    async function typeToken(user: User, tokenId: string) {
      await fill(user, transferPanel().getByLabelText("Token ID"), tokenId);
    }

    it("says nothing while the token ID is incomplete", async () => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await typeToken(user, "0.0");

      expect(transferPanel().queryByText(/decimal/)).not.toBeInTheDocument();
    });

    it("says nothing while the tokens of the account are loading", async () => {
      const request = deferred<AccountInfo>();
      getAccountMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await typeToken(user, "0.0.3000");

      expect(transferPanel().queryByText(/decimal/)).not.toBeInTheDocument();

      await act(async () => {
        request.resolve(INFO);
      });

      expect(
        transferPanel().getByText(hintFor("1 unit", "0.01")),
      ).toBeInTheDocument();
    });

    it("tells what the amount is worth for a token that is held", async () => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await typeToken(user, "0.0.3000");

      expect(
        transferPanel().getByText(hintFor("1 unit", "0.01")),
      ).toBeInTheDocument();
    });

    it("follows the amount that is typed", async () => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);
      await typeToken(user, "0.0.3000");

      await fill(user, transferPanel().getByLabelText(/^Amount/), "150");

      expect(
        transferPanel().getByText(hintFor("150 units", "1.50")),
      ).toBeInTheDocument();
    });

    it("only tells the decimals when the amount is not a number", async () => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);
      await typeToken(user, "0.0.3000");

      await fill(user, transferPanel().getByLabelText(/^Amount/), "abc");

      expect(transferPanel().getByText(HINT_BASE)).toBeInTheDocument();
    });

    it("says the decimals are unknown for a token not held", async () => {
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await typeToken(user, "0.0.9999");

      expect(transferPanel().getByText(HINT_UNKNOWN)).toBeInTheDocument();
    });

    it("says the decimals are unknown when reading fails", async () => {
      getAccountMock.mockRejectedValue(new ApiError(404, "Not found."));
      const user = userEvent.setup();
      await renderPage(TEST_ACCOUNT);

      await typeToken(user, "0.0.3000");

      expect(transferPanel().getByText(HINT_UNKNOWN)).toBeInTheDocument();
    });
  });

  describe("for a reader", () => {
    beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(false)));

    it.each([
      "Create a token",
      "Associate the active account",
      "Transfer tokens",
      "Send the operator's tokens",
    ])("shows a message instead of the form: %s", async (title) => {
      await renderPage();

      const panel = within(getPanel(title));
      expect(panel.getByText(READ_ONLY)).toBeInTheDocument();
      expect(panel.queryByRole("button")).not.toBeInTheDocument();
      expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
      expect(panel.queryByRole("link")).not.toBeInTheDocument();
    });

    it("can still read the list of tokens", async () => {
      await renderPage();

      const panel = within(getPanel("Tokens created here"));
      expect(listTokensMock).toHaveBeenCalled();
      expect(panel.queryByText(READ_ONLY)).not.toBeInTheDocument();
    });
  });
});
