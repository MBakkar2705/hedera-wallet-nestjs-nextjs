import { useEffect } from "react";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { checkPrivateKey } from "@/lib/account-key";
import {
  createAccount,
  getAccount,
  type AccountInfo,
  type CreatedAccount,
} from "@/lib/accounts";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { useActiveAccount } from "@/lib/active-account";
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
import AccountsPage from "./page";

// The check of the key is tested in lib/account-key.spec.ts, with the real SDK.
jest.mock("@/lib/account-key", () => ({ checkPrivateKey: jest.fn() }));
jest.mock("@/lib/accounts", () => ({
  ...jest.requireActual("@/lib/accounts"),
  createAccount: jest.fn(),
  getAccount: jest.fn(),
}));

const checkPrivateKeyMock = jest.mocked(checkPrivateKey);
const createAccountMock = jest.mocked(createAccount);
const getAccountMock = jest.mocked(getAccount);

const BALANCE_ERROR = "Enter a number greater than or equal to 0.";
const ID_ERROR = "Enter an account ID like 0.0.123456.";
const KEY_MISSING_ERROR = "Enter the private key of this account.";
const INVALID_BALANCES = ["", "   ", "abc", "-1", "Infinity"];
const INVALID_IDS = ["", "abc", "0.0", "0.0.abc", "0.0.1.2"];

const CREATED: CreatedAccount = {
  accountId: "0.0.800",
  publicKey: "not-a-real-public-key",
  privateKey: "not-a-real-private-key",
  initialBalance: 10,
};

const INFO: AccountInfo = {
  accountId: "0.0.5",
  hbarBalance: "10 HBAR",
  tokenAssociations: ["0.0.3000", "0.0.3001"],
  balance: { hbar: "10", tinybars: "1000000000" },
  tokens: [
    {
      tokenId: "0.0.3000",
      symbol: "MTK",
      balance: "500",
      decimals: 2,
      amount: "5.00",
    },
    {
      tokenId: "0.0.3001",
      symbol: "OLD",
      balance: "700",
      decimals: null,
      amount: null,
    },
  ],
  key: { type: "ED25519", publicKey: "not-a-real-public-key" },
};

const OTHER_INFO: AccountInfo = {
  accountId: "0.0.6",
  hbarBalance: "3 HBAR",
  tokenAssociations: [],
  balance: { hbar: "3", tinybars: "300000000" },
  tokens: [],
  key: null,
};

// Tells the test which account is active, without showing it in the page.
const onAccount = jest.fn();

function Probe() {
  const { account } = useActiveAccount();
  useEffect(() => {
    onAccount(account);
  }, [account]);
  return null;
}

function renderPage() {
  return renderWithAccount(
    <>
      <Probe />
      <AccountsPage />
    </>,
  );
}

const createPanel = () => within(getPanel("Create an account"));
const lookupPanel = () => within(getPanel("Look up an account"));
const activatePanel = () => within(getPanel("Use an existing account"));

// The balance keeps its default value of 10 when none is given.
async function createWith(user: User, balance?: string) {
  if (balance !== undefined) {
    const field = createPanel().getByLabelText("Initial balance (HBAR)");
    await fill(user, field, balance);
  }
  await user.click(
    createPanel().getByRole("button", { name: "Create account" }),
  );
}

async function lookUp(user: User, accountId: string) {
  await fill(user, lookupPanel().getByLabelText("Account ID"), accountId);
  await user.click(lookupPanel().getByRole("button", { name: "Get info" }));
}

async function useAccount(user: User, accountId: string, key: string) {
  const panel = activatePanel();
  await fill(user, panel.getByLabelText("Account ID"), accountId);
  await fill(user, panel.getByLabelText("Private key (testnet only)"), key);
  await user.click(panel.getByRole("button", { name: "Use this account" }));
}

beforeEach(() => {
  getAccountMock.mockResolvedValue(INFO);
  checkPrivateKeyMock.mockResolvedValue("match");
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

describe("AccountsPage", () => {
  it("shows the title and the three panels", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "Accounts" }),
    ).toBeInTheDocument();
    expect(getPanel("Create an account")).toBeInTheDocument();
    expect(getPanel("Look up an account")).toBeInTheDocument();
    expect(getPanel("Use an existing account")).toBeInTheDocument();
  });

  describe("create an account", () => {
    it("starts with a balance of 10", () => {
      renderPage();

      const field = createPanel().getByLabelText("Initial balance (HBAR)");
      expect(field).toHaveValue("10");
    });

    it.each(INVALID_BALANCES)("refuses the balance %j", async (balance) => {
      const user = userEvent.setup();
      renderPage();

      await createWith(user, balance);

      expect(createPanel().getByRole("alert")).toHaveTextContent(BALANCE_ERROR);
      expect(createAccountMock).not.toHaveBeenCalled();
    });

    it("sends the default balance of 10 as a number", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      renderPage();

      await createWith(user);

      expect(createAccountMock).toHaveBeenCalledWith(10);
      await createPanel().findByText(/created with/);
    });

    it("accepts a balance of 0", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      renderPage();

      await createWith(user, "0");

      expect(createAccountMock).toHaveBeenCalledWith(0);
      await createPanel().findByText(/created with/);
    });

    it("sends a decimal balance as a number", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      renderPage();

      await createWith(user, "2.5");

      expect(createAccountMock).toHaveBeenCalledWith(2.5);
      await createPanel().findByText(/created with/);
    });

    it("shows the new account and its two keys", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      renderPage();

      await createWith(user);

      expect(await createPanel().findByText(/created with/)).toHaveTextContent(
        "Account 0.0.800 created with 10 HBAR.",
      );
      expect(createPanel().getByText("Public key")).toBeInTheDocument();
      expect(
        createPanel().getByText("Private key (testnet only)"),
      ).toBeInTheDocument();
      expect(
        createPanel().getByText(CREATED.publicKey, { selector: "code" }),
      ).toBeInTheDocument();
      expect(
        createPanel().getByText(CREATED.privateKey, { selector: "code" }),
      ).toBeInTheDocument();
      expect(createPanel().getByText(/^Copying puts the key/)).toBeVisible();
      expect(createPanel().getByText(/memory only/)).toBeVisible();
    });

    it("makes the new account the active account", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      renderPage();
      await createWith(user);
      await createPanel().findByText(/created with/);

      await user.click(
        createPanel().getByRole("button", { name: "Use this account" }),
      );

      expect(onAccount).toHaveBeenLastCalledWith({
        accountId: "0.0.800",
        privateKey: CREATED.privateKey,
      });
    });

    it("hides the keys on request", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const user = userEvent.setup();
      renderPage();
      await createWith(user);
      await createPanel().findByText(/created with/);

      await user.click(
        createPanel().getByRole("button", { name: "Hide the keys" }),
      );

      expect(createPanel().queryByText(/created with/)).not.toBeInTheDocument();
      expect(
        createPanel().queryByText(CREATED.privateKey),
      ).not.toBeInTheDocument();
    });

    it("disables the button while the account is created", async () => {
      const request = deferred<CreatedAccount>();
      createAccountMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      renderPage();

      await createWith(user);

      expect(
        createPanel().getByRole("button", { name: "Creating..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(CREATED);
      });

      expect(
        await createPanel().findByRole("button", { name: "Create account" }),
      ).toBeEnabled();
    });

    it("shows the error of the backend and no account", async () => {
      createAccountMock.mockRejectedValue(new ApiError(500, "Hedera is down."));
      const user = userEvent.setup();
      renderPage();

      await createWith(user);

      expect(await createPanel().findByRole("alert")).toHaveTextContent(
        "Hedera is down.",
      );
      expect(createPanel().queryByText(/created with/)).not.toBeInTheDocument();
    });
  });

  describe("look up an account", () => {
    it.each(INVALID_IDS)("refuses the account ID %j", async (id) => {
      const user = userEvent.setup();
      renderPage();

      await lookUp(user, id);

      expect(lookupPanel().getByRole("alert")).toHaveTextContent(ID_ERROR);
      expect(getAccountMock).not.toHaveBeenCalled();
    });

    it("asks for the account ID without its spaces", async () => {
      const user = userEvent.setup();
      renderPage();

      await lookUp(user, " 0.0.5 ");

      expect(getAccountMock).toHaveBeenCalledWith("0.0.5");
      await lookupPanel().findByText("Balance");
    });

    it("shows the balance, the key and the number of tokens", async () => {
      const user = userEvent.setup();
      renderPage();

      await lookUp(user, "0.0.5");

      const balanceLabel = await lookupPanel().findByText("Balance");
      const countLabel = lookupPanel().getByText("Token associations");
      expect(lookupPanel().getByText("0.0.5")).toBeInTheDocument();
      expect(balanceLabel.nextElementSibling).toHaveTextContent("10 HBAR");
      expect(countLabel.nextElementSibling).toHaveTextContent(/^2$/);
      expect(lookupPanel().getByText("Public key (ED25519)")).toBeVisible();
      expect(
        lookupPanel().getByText("not-a-real-public-key", { selector: "code" }),
      ).toBeVisible();
    });

    it("lists each token with its amount and its decimals", async () => {
      const user = userEvent.setup();
      renderPage();

      await lookUp(user, "0.0.5");

      expect(await lookupPanel().findByText("MTK")).toBeInTheDocument();
      expect(lookupPanel().getByText("0.0.3000")).toBeInTheDocument();
      expect(lookupPanel().getByText("5.00")).toBeInTheDocument();
      expect(
        lookupPanel().getByText("500 units \u00b7 2 decimals"),
      ).toBeInTheDocument();
      expect(lookupPanel().getByText("OLD")).toBeInTheDocument();
      expect(lookupPanel().getByText("0.0.3001")).toBeInTheDocument();
      expect(lookupPanel().getByText("700")).toBeInTheDocument();
      expect(lookupPanel().getByText("decimals unknown")).toBeInTheDocument();
    });

    it("says so when the key is not a single key", async () => {
      getAccountMock.mockResolvedValue(OTHER_INFO);
      const user = userEvent.setup();
      renderPage();

      await lookUp(user, "0.0.6");

      expect(
        await lookupPanel().findByText(
          "The key of this account is not a single key.",
        ),
      ).toBeInTheDocument();
      expect(lookupPanel().queryByText(/^Public key/)).not.toBeInTheDocument();
      expect(lookupPanel().queryByRole("list")).not.toBeInTheDocument();
    });

    it("replaces the previous result with the new one", async () => {
      getAccountMock.mockResolvedValueOnce(INFO);
      getAccountMock.mockResolvedValueOnce(OTHER_INFO);
      const user = userEvent.setup();
      renderPage();
      await lookUp(user, "0.0.5");
      await lookupPanel().findByText("MTK");

      await lookUp(user, "0.0.6");

      expect(await lookupPanel().findByText("3 HBAR")).toBeInTheDocument();
      expect(lookupPanel().queryByText("10 HBAR")).not.toBeInTheDocument();
      expect(lookupPanel().queryByText("MTK")).not.toBeInTheDocument();
    });

    it("removes the previous result when the lookup fails", async () => {
      getAccountMock.mockResolvedValueOnce(INFO);
      getAccountMock.mockRejectedValueOnce(
        new ApiError(404, "Account not found."),
      );
      const user = userEvent.setup();
      renderPage();
      await lookUp(user, "0.0.5");
      await lookupPanel().findByText("MTK");

      await lookUp(user, "0.0.6");

      expect(await lookupPanel().findByRole("alert")).toHaveTextContent(
        "Account not found.",
      );
      expect(lookupPanel().queryByText("MTK")).not.toBeInTheDocument();
    });

    it("removes the previous result for an invalid account ID", async () => {
      const user = userEvent.setup();
      renderPage();
      await lookUp(user, "0.0.5");
      await lookupPanel().findByText("MTK");

      await lookUp(user, "abc");

      expect(lookupPanel().getByRole("alert")).toHaveTextContent(ID_ERROR);
      expect(lookupPanel().queryByText("MTK")).not.toBeInTheDocument();
      expect(lookupPanel().queryByText("10 HBAR")).not.toBeInTheDocument();
      expect(getAccountMock).toHaveBeenCalledTimes(1);
    });

    it("disables the button while the account is searched", async () => {
      const request = deferred<AccountInfo>();
      getAccountMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      renderPage();

      await lookUp(user, "0.0.5");

      expect(
        lookupPanel().getByRole("button", { name: "Searching..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(INFO);
      });

      expect(
        await lookupPanel().findByRole("button", { name: "Get info" }),
      ).toBeEnabled();
    });
  });

  describe("use an existing account", () => {
    it.each(INVALID_IDS)("refuses the account ID %j", async (id) => {
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, id, TEST_ACCOUNT.privateKey);

      expect(activatePanel().getByRole("alert")).toHaveTextContent(ID_ERROR);
      expect(getAccountMock).not.toHaveBeenCalled();
    });

    it.each(["", "   "])("refuses the private key %j", async (key) => {
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", key);

      expect(activatePanel().getByRole("alert")).toHaveTextContent(
        KEY_MISSING_ERROR,
      );
      expect(getAccountMock).not.toHaveBeenCalled();
    });

    it("checks the account ID before the private key", async () => {
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "abc", "");

      expect(activatePanel().getByRole("alert")).toHaveTextContent(ID_ERROR);
    });

    it("activates the account when the key belongs to it", async () => {
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", ` ${TEST_ACCOUNT.privateKey} `);

      await waitFor(() =>
        expect(onAccount).toHaveBeenLastCalledWith({
          accountId: "0.0.5",
          privateKey: TEST_ACCOUNT.privateKey,
        }),
      );
      expect(getAccountMock).toHaveBeenCalledWith("0.0.5");
      expect(checkPrivateKeyMock).toHaveBeenCalledWith(
        TEST_ACCOUNT.privateKey,
        INFO.key,
      );
      expect(activatePanel().queryByRole("alert")).not.toBeInTheDocument();
    });

    it("empties the key field once the account is active", async () => {
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      const field = activatePanel().getByLabelText(
        "Private key (testnet only)",
      );
      await waitFor(() => expect(field).toHaveValue(""));
      expect(onAccount).toHaveBeenLastCalledWith({
        accountId: "0.0.5",
        privateKey: TEST_ACCOUNT.privateKey,
      });
      expect(document.body.innerHTML).not.toContain(TEST_ACCOUNT.privateKey);
    });

    it("refuses an account whose key is not a single key", async () => {
      getAccountMock.mockResolvedValue({ ...INFO, key: null });
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      expect(await activatePanel().findByRole("alert")).toHaveTextContent(
        "The key of this account is not a single key. This application signs with one key only.",
      );
      expect(checkPrivateKeyMock).not.toHaveBeenCalled();
      expect(onAccount).not.toHaveBeenCalledWith(expect.anything());
    });

    it("refuses a private key that cannot be read", async () => {
      checkPrivateKeyMock.mockResolvedValue("unreadable");
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", "abcd");

      expect(await activatePanel().findByRole("alert")).toHaveTextContent(
        "The private key cannot be read. Enter its 64 hexadecimal characters, or its DER form.",
      );
      expect(onAccount).not.toHaveBeenCalledWith(expect.anything());
    });

    it("refuses a key that does not belong to the account", async () => {
      checkPrivateKeyMock.mockResolvedValue("mismatch");
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      expect(await activatePanel().findByRole("alert")).toHaveTextContent(
        "This private key does not belong to this account.",
      );
      expect(onAccount).not.toHaveBeenCalledWith(expect.anything());
    });

    it("says an unknown account does not exist", async () => {
      getAccountMock.mockRejectedValue(new ApiError(404, "Not found."));
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      expect(await activatePanel().findByRole("alert")).toHaveTextContent(
        "This account does not exist on the Hedera testnet.",
      );
      expect(checkPrivateKeyMock).not.toHaveBeenCalled();
      expect(onAccount).not.toHaveBeenCalledWith(expect.anything());
    });

    it("shows the other errors of the backend as they are", async () => {
      getAccountMock.mockRejectedValue(new ApiError(500, "Server error."));
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      expect(await activatePanel().findByRole("alert")).toHaveTextContent(
        "Server error.",
      );
      expect(onAccount).not.toHaveBeenCalledWith(expect.anything());
    });

    it("disables the button while the account is checked", async () => {
      const request = deferred<AccountInfo>();
      getAccountMock.mockReturnValue(request.promise);
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      expect(
        activatePanel().getByRole("button", { name: "Checking..." }),
      ).toBeDisabled();

      await act(async () => {
        request.resolve(INFO);
      });

      expect(
        await activatePanel().findByRole("button", {
          name: "Use this account",
        }),
      ).toBeEnabled();
    });

    it("does not let the browser keep the private key", () => {
      renderPage();

      const field = activatePanel().getByLabelText(
        "Private key (testnet only)",
      );
      expect(field).toHaveAttribute("type", "text");
      expect(field).toHaveAttribute("autocomplete", "off");
      expect(field).toHaveAttribute("autocapitalize", "off");
      expect(field).toHaveAttribute("autocorrect", "off");
      expect(field).toHaveAttribute("spellcheck", "false");
    });
  });

  describe("the private key", () => {
    it("stays out of the storages and the console when used", async () => {
      const leaks = watchLeaks();
      const user = userEvent.setup();
      renderPage();

      await useAccount(user, "0.0.5", TEST_ACCOUNT.privateKey);

      await waitFor(() =>
        expect(onAccount).toHaveBeenLastCalledWith({
          accountId: "0.0.5",
          privateKey: TEST_ACCOUNT.privateKey,
        }),
      );
      leaks.expectNoLeak(TEST_ACCOUNT.privateKey);
    });

    it("stays out of the storages for a new account too", async () => {
      createAccountMock.mockResolvedValue(CREATED);
      const leaks = watchLeaks();
      const user = userEvent.setup();
      renderPage();
      await createWith(user);
      await createPanel().findByText(/created with/);

      await user.click(
        createPanel().getByRole("button", { name: "Use this account" }),
      );

      expect(onAccount).toHaveBeenLastCalledWith({
        accountId: "0.0.800",
        privateKey: CREATED.privateKey,
      });
      leaks.expectNoLeak(CREATED.privateKey);
    });
  });

  describe("for a reader", () => {
    beforeEach(() => jest.mocked(useAuth).mockReturnValue(signedInAs(false)));

    it.each(["Create an account", "Use an existing account"])(
      "shows a message instead of the form: %s",
      (title) => {
        renderPage();

        const panel = within(getPanel(title));
        expect(panel.getByText(READ_ONLY)).toBeInTheDocument();
        expect(panel.queryByRole("button")).not.toBeInTheDocument();
        expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
      },
    );

    it("can still look up an account", () => {
      renderPage();

      const panel = within(getPanel("Look up an account"));
      expect(panel.getByRole("button", { name: "Get info" })).toBeEnabled();
      expect(panel.queryByText(READ_ONLY)).not.toBeInTheDocument();
    });
  });
});
