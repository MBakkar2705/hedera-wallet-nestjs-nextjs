"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "@/lib/api";
import {
  ACCOUNT_ID_PATTERN,
  getAccount,
  type AccountToken,
} from "@/lib/accounts";
import { describeUnits } from "@/lib/token-amount";
import { useActiveAccount } from "@/lib/active-account";
import {
  associateToken,
  createToken,
  listTokens,
  transferToken,
  TOKEN_ID_PATTERN,
  type AssociateTokenResult,
  type CreatedToken,
  type TokenListPage,
  type TransferTokenResult,
} from "@/lib/tokens";
import { NoActiveAccount } from "@/components/NoActiveAccount";
import { Button } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Callout";
import { CodeValue } from "@/components/ui/CodeValue";
import { Field, Input } from "@/components/ui/Field";
import { PageHeader, Panel, PanelList } from "@/components/ui/Panel";
import { WriterOnly } from "@/components/WriterOnly";

// The backend accepts 1 to 100 tokens per page.
const TOKENS_PER_PAGE = 10;

// The checks of the two forms that send tokens. Returns the error to show.
function checkTransfer(
  toAccountId: string,
  tokenId: string,
  amountText: string,
): string | null {
  if (!ACCOUNT_ID_PATTERN.test(toAccountId)) {
    return "Enter a recipient account ID like 0.0.123456.";
  }
  if (!TOKEN_ID_PATTERN.test(tokenId)) {
    return "Enter a token ID like 0.0.123456.";
  }
  // The backend requires an integer of at least 1.
  const amount = Number(amountText);
  if (amountText.trim() === "" || !Number.isInteger(amount) || amount < 1) {
    return "Enter a whole amount, at least 1.";
  }
  return null;
}

function TransferResult({ result }: { result: TransferTokenResult }) {
  return (
    <Callout tone="success">
      <p>Status: {result.status}</p>
      <p>
        {result.amount} of token {result.tokenId} sent from {result.from} to{" "}
        {result.to}
      </p>
      <CodeValue label="Transaction ID" value={result.transactionId} />
    </Callout>
  );
}

export default function TokensPage() {
  const { account } = useActiveAccount();

  // Create a token
  const [nameInput, setNameInput] = useState("");
  const [symbolInput, setSymbolInput] = useState("");
  const [supplyInput, setSupplyInput] = useState("1000");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedToken | null>(null);

  // Associate the active account with a token
  const [associateTokenInput, setAssociateTokenInput] = useState("");
  const [associating, setAssociating] = useState(false);
  const [associateError, setAssociateError] = useState<string | null>(null);
  const [associated, setAssociated] = useState<AssociateTokenResult | null>(
    null,
  );

  // Transfer a token from the active account
  const [toAccountIdInput, setToAccountIdInput] = useState("");
  const [transferTokenInput, setTransferTokenInput] = useState("");
  const [amountInput, setAmountInput] = useState("1");
  const [sending, setSending] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferred, setTransferred] = useState<TransferTokenResult | null>(
    null,
  );

  // Send a token held by the operator
  const [operatorToInput, setOperatorToInput] = useState("");
  const [operatorTokenInput, setOperatorTokenInput] = useState("");
  const [operatorAmountInput, setOperatorAmountInput] = useState("1");
  const [operatorSending, setOperatorSending] = useState(false);
  const [operatorError, setOperatorError] = useState<string | null>(null);
  const [operatorSent, setOperatorSent] = useState<TransferTokenResult | null>(
    null,
  );

  // The tokens created through the backend, one page at a time
  const [listPage, setListPage] = useState(1);
  // Bumped after a creation, to load the list again.
  const [listVersion, setListVersion] = useState(0);
  const [tokenList, setTokenList] = useState<TokenListPage | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  useEffect(() => {
    // A late answer must not replace a newer one.
    let cancelled = false;

    async function load() {
      try {
        const result = await listTokens(listPage, TOKENS_PER_PAGE);
        if (cancelled) return;
        setTokenList(result);
        setListError(null);
      } catch (caught) {
        if (cancelled) return;
        setListError(getErrorMessage(caught));
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [listPage, listVersion]);

  // The tokens of the active account, to tell the decimals of the token typed
  // in the form of the transfer. Bumped after an association or a transfer.
  const [holdings, setHoldings] = useState<{
    accountId: string;
    tokens: AccountToken[];
  } | null>(null);
  const [holdingsVersion, setHoldingsVersion] = useState(0);
  const activeAccountId = account?.accountId ?? null;

  useEffect(() => {
    if (activeAccountId === null) return;
    // A late answer must not replace a newer one.
    let cancelled = false;

    async function loadHoldings(accountId: string) {
      try {
        const info = await getAccount(accountId);
        if (!cancelled) setHoldings({ accountId, tokens: info.tokens });
      } catch {
        // The hint then says that the decimals are unknown.
        if (!cancelled) setHoldings({ accountId, tokens: [] });
      }
    }

    void loadHoldings(activeAccountId);
    return () => {
      cancelled = true;
    };
  }, [activeAccountId, holdingsVersion]);

  const totalPages = tokenList
    ? Math.max(1, Math.ceil(tokenList.total / tokenList.limit))
    : 1;

  // Nothing is said while the tokens are loading or while the ID is incomplete.
  const typedToken = transferTokenInput.trim();
  const holding =
    holdings?.accountId === activeAccountId
      ? holdings?.tokens.find((token) => token.tokenId === typedToken)
      : undefined;
  const unitsHint =
    holdings?.accountId === activeAccountId && TOKEN_ID_PATTERN.test(typedToken)
      ? describeUnits(
          holding?.decimals ?? null,
          holding?.symbol ?? "",
          amountInput,
        )
      : undefined;

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = nameInput.trim();
    const symbol = symbolInput.trim();
    const initialSupply = Number(supplyInput);

    if (name === "" || symbol === "") {
      setCreateError("Enter a name and a symbol.");
      return;
    }
    // The backend requires an integer of at least 1.
    if (
      supplyInput.trim() === "" ||
      !Number.isInteger(initialSupply) ||
      initialSupply < 1
    ) {
      setCreateError("Enter a whole number of tokens, at least 1.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    setCreated(null);
    try {
      const token = await createToken({ name, symbol, initialSupply });
      setCreated(token);
      // Pre-fill the next forms with the new token.
      setAssociateTokenInput(token.tokenId);
      setTransferTokenInput(token.tokenId);
      setOperatorTokenInput(token.tokenId);
      // The new token is the newest: show the first page again.
      setListPage(1);
      setListVersion((version) => version + 1);
    } catch (caught) {
      setCreateError(getErrorMessage(caught));
    } finally {
      setCreating(false);
    }
  }

  async function handleAssociate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account) return;

    const tokenId = associateTokenInput.trim();
    if (!TOKEN_ID_PATTERN.test(tokenId)) {
      setAssociateError("Enter a token ID like 0.0.123456.");
      return;
    }

    setAssociating(true);
    setAssociateError(null);
    setAssociated(null);
    try {
      setAssociated(
        await associateToken({
          accountId: account.accountId,
          privateKey: account.privateKey,
          tokenId,
        }),
      );
      setHoldingsVersion((version) => version + 1);
    } catch (caught) {
      setAssociateError(getErrorMessage(caught));
    } finally {
      setAssociating(false);
    }
  }

  async function handleTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account) return;

    const toAccountId = toAccountIdInput.trim();
    const tokenId = transferTokenInput.trim();
    const amount = Number(amountInput);

    const invalid = checkTransfer(toAccountId, tokenId, amountInput);
    if (invalid) {
      setTransferError(invalid);
      return;
    }

    setSending(true);
    setTransferError(null);
    setTransferred(null);
    try {
      setTransferred(
        await transferToken({
          fromAccountId: account.accountId,
          fromPrivateKey: account.privateKey,
          toAccountId,
          tokenId,
          amount,
        }),
      );
      setHoldingsVersion((version) => version + 1);
    } catch (caught) {
      setTransferError(getErrorMessage(caught));
    } finally {
      setSending(false);
    }
  }

  async function handleOperatorSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const toAccountId = operatorToInput.trim();
    const tokenId = operatorTokenInput.trim();
    const amount = Number(operatorAmountInput);

    const invalid = checkTransfer(toAccountId, tokenId, operatorAmountInput);
    if (invalid) {
      setOperatorError(invalid);
      return;
    }

    setOperatorSending(true);
    setOperatorError(null);
    setOperatorSent(null);
    try {
      // No sender and no key: the backend has Vault sign for the operator.
      setOperatorSent(await transferToken({ toAccountId, tokenId, amount }));
      // The active account may be the recipient.
      setHoldingsVersion((version) => version + 1);
    } catch (caught) {
      setOperatorError(getErrorMessage(caught));
    } finally {
      setOperatorSending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-6 py-10">
      <PageHeader
        title="Tokens"
        description="Create a token, associate an account with it, and send tokens between accounts."
      />

      <PanelList>
        <Panel
          title="Create a token"
          description="The new tokens are held by the operator account of the backend. To send them to another account, use “Send the operator's tokens” below."
        >
          <WriterOnly>
            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <Field label="Name">
                <Input
                  value={nameInput}
                  onChange={(event) => setNameInput(event.target.value)}
                  placeholder="MyToken"
                />
              </Field>
              <Field label="Symbol">
                <Input
                  value={symbolInput}
                  onChange={(event) => setSymbolInput(event.target.value)}
                  placeholder="MTK"
                />
              </Field>
              <Field label="Initial supply (whole number, at least 1)">
                <Input
                  value={supplyInput}
                  onChange={(event) => setSupplyInput(event.target.value)}
                  inputMode="numeric"
                />
              </Field>
              <Button type="submit" disabled={creating}>
                {creating ? "Creating..." : "Create token"}
              </Button>
            </form>
          </WriterOnly>

          {createError && <Callout tone="danger">{createError}</Callout>}

          {created && (
            <Callout tone="success">
              <p>
                Token <strong>{created.tokenId}</strong> created: {created.name}{" "}
                ({created.symbol}), supply {created.initialSupply}.
              </p>
              <CodeValue label="Token ID" value={created.tokenId} />
            </Callout>
          )}
        </Panel>

        <Panel
          title="Tokens created here"
          description="The tokens created through this backend, newest first. Tokens created elsewhere are not listed."
        >
          {listError && <Callout tone="danger">{listError}</Callout>}

          {!tokenList && !listError && <p className="text-muted">Loading...</p>}

          {tokenList && tokenList.items.length === 0 && (
            <p className="text-muted">
              No token has been created through this backend yet.
            </p>
          )}

          {tokenList && tokenList.items.length > 0 && (
            <>
              <ul className="divide-y divide-line">
                {tokenList.items.map((token) => (
                  <li
                    key={token.tokenId}
                    className="flex items-baseline justify-between gap-4 py-2"
                  >
                    <span>
                      <strong>{token.symbol}</strong>{" "}
                      <span className="text-muted">{token.name}</span>
                      <span className="block font-mono text-sm text-muted">
                        {token.tokenId}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-medium tabular-nums">
                        {token.initialSupply}
                      </span>
                      <span className="block text-sm text-muted">
                        initial supply
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between gap-4">
                <Button
                  variant="quiet"
                  onClick={() => setListPage((page) => page - 1)}
                  disabled={tokenList.page <= 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted tabular-nums">
                  Page {tokenList.page} of {totalPages} ({tokenList.total}{" "}
                  tokens)
                </span>
                <Button
                  variant="quiet"
                  onClick={() => setListPage((page) => page + 1)}
                  disabled={tokenList.page >= totalPages}
                >
                  Next
                </Button>
              </div>
            </>
          )}
        </Panel>

        <Panel
          title="Associate the active account"
          description="An account must be associated with a token before it can receive it. This uses the active account."
        >
          <WriterOnly>
            {account ? (
              <form onSubmit={handleAssociate} className="flex flex-col gap-4">
                <p>
                  Account:{" "}
                  <strong className="font-mono">{account.accountId}</strong>
                </p>
                <Field label="Token ID">
                  <Input
                    value={associateTokenInput}
                    onChange={(event) =>
                      setAssociateTokenInput(event.target.value)
                    }
                    placeholder="0.0.123456"
                  />
                </Field>
                <Button type="submit" disabled={associating}>
                  {associating ? "Associating..." : "Associate"}
                </Button>
              </form>
            ) : (
              <NoActiveAccount />
            )}
          </WriterOnly>

          {associateError && <Callout tone="danger">{associateError}</Callout>}

          {associated && (
            <Callout tone="success">
              <p>Status: {associated.status}</p>
              <p>
                Account {associated.accountId} associated with token{" "}
                {associated.tokenId}.
              </p>
            </Callout>
          )}
        </Panel>

        <Panel
          title="Transfer tokens"
          description="Sent from the active account. The recipient must be associated with the token first."
        >
          <WriterOnly>
            {account ? (
              <form onSubmit={handleTransfer} className="flex flex-col gap-4">
                <p>
                  From account:{" "}
                  <strong className="font-mono">{account.accountId}</strong>
                </p>
                <Field label="Recipient account ID">
                  <Input
                    value={toAccountIdInput}
                    onChange={(event) =>
                      setToAccountIdInput(event.target.value)
                    }
                    placeholder="0.0.123456"
                  />
                </Field>
                <Field label="Token ID">
                  <Input
                    value={transferTokenInput}
                    onChange={(event) =>
                      setTransferTokenInput(event.target.value)
                    }
                    placeholder="0.0.123456"
                  />
                </Field>
                <Field
                  label="Amount in units (whole number, at least 1)"
                  hint={unitsHint}
                >
                  <Input
                    value={amountInput}
                    onChange={(event) => setAmountInput(event.target.value)}
                    inputMode="numeric"
                  />
                </Field>
                <Button type="submit" disabled={sending}>
                  {sending ? "Sending..." : "Send"}
                </Button>
              </form>
            ) : (
              <NoActiveAccount />
            )}
          </WriterOnly>

          {transferError && <Callout tone="danger">{transferError}</Callout>}

          {transferred && <TransferResult result={transferred} />}
        </Panel>

        <Panel
          title="Send the operator's tokens"
          description="No key to enter: the backend signs for the operator with Vault. The recipient must be associated with the token first."
        >
          <WriterOnly>
            <form onSubmit={handleOperatorSend} className="flex flex-col gap-4">
              <Field label="Recipient account ID">
                <Input
                  value={operatorToInput}
                  onChange={(event) => setOperatorToInput(event.target.value)}
                  placeholder="0.0.123456"
                />
              </Field>
              <Field label="Token ID">
                <Input
                  value={operatorTokenInput}
                  onChange={(event) =>
                    setOperatorTokenInput(event.target.value)
                  }
                  placeholder="0.0.123456"
                />
              </Field>
              <Field label="Amount in units (whole number, at least 1)">
                <Input
                  value={operatorAmountInput}
                  onChange={(event) =>
                    setOperatorAmountInput(event.target.value)
                  }
                  inputMode="numeric"
                />
              </Field>
              <Button type="submit" disabled={operatorSending}>
                {operatorSending ? "Sending..." : "Send"}
              </Button>
            </form>
          </WriterOnly>

          {operatorError && <Callout tone="danger">{operatorError}</Callout>}

          {operatorSent && <TransferResult result={operatorSent} />}
        </Panel>
      </PanelList>
    </main>
  );
}
