import { inspect } from "node:util";
import { useEffect, type ReactElement } from "react";
import { render, screen } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import type { Auth } from "@/lib/auth";
import {
  ActiveAccountProvider,
  useActiveAccount,
  type ActiveAccount,
} from "@/lib/active-account";

// Helpers shared by the specs of the pages. This file is not part of the
// application: only specs import it.

export type User = ReturnType<typeof userEvent.setup>;

// A fake account. The key is a placeholder, not a real key.
export const TEST_ACCOUNT: ActiveAccount = {
  accountId: "0.0.5",
  privateKey: "not-a-real-private-key",
};

// What useAuth returns to a signed-in user, for the specs that mock it.
export function signedInAs(canWrite: boolean): Auth {
  const userName = canWrite ? "writer-demo" : "reader-demo";
  return {
    state: { status: "signedIn", userName, canWrite },
    signIn: () => undefined,
    signOut: () => undefined,
  };
}

// A token that only looks like one: it is not signed and no server accepts it.
// The claims are written in base64url, as in a token of Keycloak.
export function fakeToken(claims: object): string {
  const payload = btoa(JSON.stringify(claims))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `not-a-real-header.${payload}.not-a-real-signature`;
}

// Activates an account as soon as it is shown.
function Activate({ account }: { account: ActiveAccount }) {
  const { activate } = useActiveAccount();
  useEffect(() => {
    activate(account);
  }, [activate, account]);
  return null;
}

// Renders a page inside the real ActiveAccountProvider, with an active
// account when one is given.
export function renderWithAccount(ui: ReactElement, account?: ActiveAccount) {
  return render(
    <ActiveAccountProvider>
      {account && <Activate account={account} />}
      {ui}
    </ActiveAccountProvider>,
  );
}

// The section of a page (a Panel) that has this title. Two panels of a page
// can have fields with the same label, so a test looks inside one panel.
export function getPanel(title: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: title });
  const section = heading.closest("section");
  if (!section) throw new Error(`No panel has the title "${title}".`);
  return section;
}

// Replaces the text of a field, even when the field already has a value.
export async function fill(user: User, field: HTMLElement, text: string) {
  await user.clear(field);
  if (text !== "") await user.type(field, text);
}

// A promise that the test settles by hand, to look at a page while its
// request is still pending.
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const CONSOLE_METHODS = ["log", "info", "warn", "error", "debug"] as const;

// Watches the places where a secret must never go: the storages, the cookies,
// the URL and the console. Call it before the action to check, and
// expectNoLeak after it. The calls to the console are kept, not printed.
export function watchLeaks() {
  const href = window.location.href;
  const spies: jest.SpyInstance[] = CONSOLE_METHODS.map((method) =>
    jest.spyOn(console, method).mockImplementation(() => undefined),
  );

  return {
    expectNoLeak(secret: string) {
      expect(window.localStorage).toHaveLength(0);
      expect(window.sessionStorage).toHaveLength(0);
      expect(document.cookie).toBe("");
      expect(window.location.href).toBe(href);
      expect(window.location.href).not.toContain(secret);
      const logged = spies.map((spy) => inspect(spy.mock.calls, { depth: 6 }));
      expect(logged.join("\n")).not.toContain(secret);
    },
  };
}
