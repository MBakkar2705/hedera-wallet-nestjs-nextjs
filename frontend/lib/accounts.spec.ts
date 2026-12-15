/** @jest-environment node */
import { API_BASE_URL } from "./api";
import { ACCOUNT_ID_PATTERN, createAccount, getAccount } from "./accounts";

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

describe("ACCOUNT_ID_PATTERN", () => {
  it.each(["0.0.1", "0.0.1104", "12.34.56"])("accepts %s", (id) => {
    expect(ACCOUNT_ID_PATTERN.test(id)).toBe(true);
  });

  it.each(["", "0.0", "0.0.1.2", "a.b.c", " 0.0.1", "0.0.1\n"])(
    "refuses %j",
    (id) => {
      expect(ACCOUNT_ID_PATTERN.test(id)).toBe(false);
    },
  );
});

describe("createAccount", () => {
  it("posts the initial balance as JSON", async () => {
    const created = {
      accountId: "0.0.5",
      publicKey: "not-a-real-public-key",
      privateKey: "not-a-real-private-key",
      initialBalance: 10,
    };
    answer(created, 201);

    await expect(createAccount(10)).resolves.toEqual(created);

    expect(sent()).toEqual({
      url: `${API_BASE_URL}/accounts`,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: { initialBalance: 10 },
    });
  });

  it("accepts a balance of 0", async () => {
    answer({});

    await createAccount(0);

    expect(sent().body).toEqual({ initialBalance: 0 });
  });
});

describe("getAccount", () => {
  it("gets the account, without a body", async () => {
    answer({ accountId: "0.0.5" });

    await expect(getAccount("0.0.5")).resolves.toEqual({ accountId: "0.0.5" });

    expect(sent()).toEqual({ url: `${API_BASE_URL}/accounts/0.0.5` });
  });

  it("encodes the ID in the path", async () => {
    answer({});

    await getAccount("0.0.1/../x?a=b");

    expect(sent().url).toBe(`${API_BASE_URL}/accounts/0.0.1%2F..%2Fx%3Fa%3Db`);
  });

  it("rejects with the status of the API", async () => {
    answer({ statusCode: 404, message: "Not found" }, 404);

    await expect(getAccount("0.0.99")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "Not found",
    });
  });
});
