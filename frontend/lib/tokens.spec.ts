/** @jest-environment node */
import { API_BASE_URL } from "./api";
import {
  associateToken,
  createToken,
  listTokens,
  TOKEN_ID_PATTERN,
  transferToken,
} from "./tokens";

type Fetch = typeof fetch;

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn<ReturnType<Fetch>, Parameters<Fetch>>();

function answer(body: unknown, status = 200): void {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), { status }),
  );
}

// What the code sent to fetch: the address, the method, the headers and the
// body read back as JSON.
function sent() {
  const [url, init] = fetchMock.mock.calls[0];
  return {
    url: String(url),
    method: init?.method,
    headers: init?.headers,
    body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const JSON_HEADERS = { "Content-Type": "application/json" };

describe("TOKEN_ID_PATTERN", () => {
  it.each(["0.0.1", "0.0.11037973"])("accepts %s", (id) => {
    expect(TOKEN_ID_PATTERN.test(id)).toBe(true);
  });

  it.each(["", "0.0", "0.0.1.2", "a.b.c"])("refuses %j", (id) => {
    expect(TOKEN_ID_PATTERN.test(id)).toBe(false);
  });
});

describe("createToken", () => {
  it("posts the name, the symbol and the supply", async () => {
    const body = { name: "Gold", symbol: "GLD", initialSupply: 1000 };
    answer({ tokenId: "0.0.7", ...body }, 201);

    await expect(createToken(body)).resolves.toEqual({
      tokenId: "0.0.7",
      ...body,
    });

    expect(sent()).toEqual({
      url: `${API_BASE_URL}/tokens`,
      method: "POST",
      headers: JSON_HEADERS,
      body,
    });
  });
});

describe("listTokens", () => {
  it("gets one page, without a body", async () => {
    const page = { items: [], page: 2, limit: 25, total: 0 };
    answer(page);

    await expect(listTokens(2, 25)).resolves.toEqual(page);

    expect(sent()).toEqual({ url: `${API_BASE_URL}/tokens?page=2&limit=25` });
  });
});

describe("associateToken", () => {
  it("posts the key in the body and never in the address", async () => {
    const body = {
      accountId: "0.0.5",
      privateKey: "not-a-real-private-key",
      tokenId: "0.0.7",
    };
    answer({ status: "SUCCESS", accountId: "0.0.5", tokenId: "0.0.7" });

    await associateToken(body);

    expect(sent()).toMatchObject({
      url: `${API_BASE_URL}/tokens/associate`,
      method: "POST",
      headers: JSON_HEADERS,
      body,
    });
    expect(sent().url).not.toContain(body.privateKey);
  });
});

describe("transferToken", () => {
  it("posts the key in the body and never in the address", async () => {
    const body = {
      fromAccountId: "0.0.5",
      fromPrivateKey: "not-a-real-private-key",
      toAccountId: "0.0.6",
      tokenId: "0.0.7",
      amount: 150,
    };
    answer({ status: "SUCCESS", ...body });

    await transferToken(body);

    expect(sent()).toMatchObject({
      url: `${API_BASE_URL}/tokens/transfer`,
      method: "POST",
      headers: JSON_HEADERS,
      body,
    });
    expect(sent().url).not.toContain(body.fromPrivateKey);
  });
});
