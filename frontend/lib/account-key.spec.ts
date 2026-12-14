/** @jest-environment node */
import { PrivateKey } from "@hashgraph/sdk";
import { checkPrivateKey } from "./account-key";
import type { AccountKey } from "./accounts";

// The keys are generated for each run: no key is written in this file.
const ed25519 = PrivateKey.generateED25519();
const ecdsa = PrivateKey.generateECDSA();
const another = PrivateKey.generateED25519();

// What the backend gives for an account: the type of its key and its public
// key as raw hexadecimal.
const ed25519Account: AccountKey = {
  type: "ED25519",
  publicKey: ed25519.publicKey.toStringRaw(),
};
const ecdsaAccount: AccountKey = {
  type: "secp256k1",
  publicKey: ecdsa.publicKey.toStringRaw(),
};

type Case = [name: string, text: string, account: AccountKey];

const matching: Case[] = [
  ["a raw Ed25519 key", ed25519.toStringRaw(), ed25519Account],
  ["a raw ECDSA key", ecdsa.toStringRaw(), ecdsaAccount],
  ["an Ed25519 key in DER", ed25519.toStringDer(), ed25519Account],
  ["an ECDSA key in DER", ecdsa.toStringDer(), ecdsaAccount],
  ["a key after the prefix 0x", `0x${ecdsa.toStringRaw()}`, ecdsaAccount],
  ["a key after the prefix 0X", `0X${ed25519.toStringRaw()}`, ed25519Account],
  [
    "a key with spaces and a line break around it",
    `  ${ed25519.toStringRaw()}\n`,
    ed25519Account,
  ],
];

const mismatching: Case[] = [
  ["another Ed25519 key", another.toStringRaw(), ed25519Account],
  // A raw key does not say its type: the type of the account decides how the
  // key is read.
  [
    "a raw ECDSA key on an Ed25519 account",
    ecdsa.toStringRaw(),
    ed25519Account,
  ],
  [
    "a raw Ed25519 key on an ECDSA account",
    ed25519.toStringRaw(),
    ecdsaAccount,
  ],
  [
    "a DER ECDSA key on an Ed25519 account",
    ecdsa.toStringDer(),
    ed25519Account,
  ],
  [
    "a DER Ed25519 key on an ECDSA account",
    ed25519.toStringDer(),
    ecdsaAccount,
  ],
];

const unreadable: [name: string, text: string][] = [
  ["an empty text", ""],
  ["only spaces", "   "],
  ["only the prefix 0x", "0x"],
  ["words", "this is not a key"],
  ["an odd number of characters", `${ed25519.toStringRaw()}0`],
  ["a character that is not hexadecimal", `z${ed25519.toStringRaw().slice(1)}`],
  ["hexadecimal that is not a key", "abcd"],
  ["a key cut short", ed25519.toStringRaw().slice(0, 62)],
];

describe("checkPrivateKey", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each(matching)("matches %s", async (_name, text, account) => {
    expect(await checkPrivateKey(text, account)).toBe("match");
  });

  it.each(mismatching)("finds a mismatch for %s", async (_n, text, account) => {
    expect(await checkPrivateKey(text, account)).toBe("mismatch");
  });

  it.each(unreadable)("cannot read %s", async (_name, text) => {
    expect(await checkPrivateKey(text, ed25519Account)).toBe("unreadable");
  });

  it("does not log anything when a text cannot be read", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map(
      (method) => jest.spyOn(console, method).mockImplementation(() => {}),
    );

    for (const [, text] of unreadable) {
      await checkPrivateKey(text, ed25519Account);
    }

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
