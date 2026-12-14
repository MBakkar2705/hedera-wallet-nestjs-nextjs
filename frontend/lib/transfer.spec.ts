/** @jest-environment node */
import { API_BASE_URL } from "./api";
import { transferHbar } from "./transfer";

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

describe("transferHbar", () => {
  it("posts the key in the body and never in the address", async () => {
    const body = {
      fromAccountId: "0.0.5",
      fromPrivateKey: "not-a-real-private-key",
      toAccountId: "0.0.6",
      amount: 1,
    };
    const result = {
      status: "SUCCESS",
      transactionId: "0.0.5@1.2",
      from: "0.0.5",
      to: "0.0.6",
      amount: "1 HBAR",
      value: 1,
      unit: "HBAR",
    };
    answer(result);

    await expect(transferHbar(body)).resolves.toEqual(result);

    expect(sent()).toEqual({
      url: `${API_BASE_URL}/accounts/transfer`,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    expect(sent().url).not.toContain(body.fromPrivateKey);
  });
});
