/** @jest-environment node */
import { API_BASE_URL, ApiError, getErrorMessage, request } from "./api";
import { setAccessToken } from "./auth-token";

type Fetch = typeof fetch;

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn<ReturnType<Fetch>, Parameters<Fetch>>();

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

// The error that a promise rejects with.
async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("The promise did not reject.");
}

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  setAccessToken(null);
});

describe("request", () => {
  it("returns the JSON body of a successful answer", async () => {
    fetchMock.mockResolvedValueOnce(json({ accountId: "0.0.1" }));

    await expect(request("/accounts/0.0.1")).resolves.toEqual({
      accountId: "0.0.1",
    });
  });

  it("calls the address of the API followed by the path", async () => {
    fetchMock.mockResolvedValueOnce(json({}));

    await request("/tokens?page=1&limit=10");

    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_BASE_URL}/tokens?page=1&limit=10`,
    );
  });

  it("sends no JSON header when there is no body", async () => {
    fetchMock.mockResolvedValueOnce(json({}));

    await request("/accounts/0.0.1");

    expect(fetchMock.mock.calls[0][1]?.headers).toBeUndefined();
  });

  it("sends the token of the signed-in user", async () => {
    setAccessToken("not-a-real-token");
    fetchMock.mockResolvedValueOnce(json({}));

    await request("/tokens");

    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({
      Authorization: "Bearer not-a-real-token",
    });
  });

  it("sends the token together with a body", async () => {
    setAccessToken("not-a-real-token");
    fetchMock.mockResolvedValueOnce(json({}));

    await request("/topics", { method: "POST", body: "{}" });

    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer not-a-real-token",
    });
  });

  it("adds the JSON header when there is a body", async () => {
    fetchMock.mockResolvedValueOnce(json({}));

    await request("/accounts", {
      method: "POST",
      body: "{}",
      headers: { "X-Test": "1" },
    });

    const init = fetchMock.mock.calls[0][1];
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe("{}");
    expect(init?.headers).toEqual({
      "Content-Type": "application/json",
      "X-Test": "1",
    });
  });
});

describe("request errors", () => {
  it("rejects with status 0 when the API cannot be reached", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const error = await rejection(request("/accounts"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 0,
      message: `Cannot reach the API at ${API_BASE_URL}. Is the backend running?`,
    });
  });

  it("uses the message of the error body", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ statusCode: 404, message: "Not found", error: "Not Found" }, 404),
    );

    const error = await rejection(request("/accounts/0.0.99"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: "Not found" });
  });

  it("joins the messages of a validation error", async () => {
    const messages = ["amount must be an integer", "toAccountId is empty"];
    fetchMock.mockResolvedValueOnce(json({ message: messages }, 400));

    const error = await rejection(request("/accounts/transfer"));

    expect(error).toMatchObject({
      status: 400,
      message: "amount must be an integer, toAccountId is empty",
    });
  });

  const withoutMessage: [string, () => Response][] = [
    ["a body that is not JSON", () => new Response("<html>", { status: 500 })],
    ["a body that is null", () => json(null, 500)],
    ["a body without message", () => json({ statusCode: 500 }, 500)],
    ["a message that is not a text", () => json({ message: 42 }, 500)],
  ];

  it.each(withoutMessage)(
    "keeps the default message for %s",
    async (_name, make) => {
      fetchMock.mockResolvedValueOnce(make());

      const error = await rejection(request("/tokens"));

      expect(error).toMatchObject({
        status: 500,
        message: "Request failed with status 500.",
      });
    },
  );
});

describe("ApiError", () => {
  it("is an Error that carries the status", () => {
    const error = new ApiError(404, "Not found");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ApiError");
    expect(error.status).toBe(404);
    expect(error.message).toBe("Not found");
  });
});

describe("getErrorMessage", () => {
  it("gives the message of an error", () => {
    expect(getErrorMessage(new Error("Boom"))).toBe("Boom");
    expect(getErrorMessage(new ApiError(400, "Bad request"))).toBe(
      "Bad request",
    );
  });

  it("gives a generic message for anything else", () => {
    for (const value of ["text", 42, null, undefined, { message: "x" }]) {
      expect(getErrorMessage(value)).toBe("Unexpected error.");
    }
  });
});

describe("API_BASE_URL", () => {
  const original = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = original;
    }
    jest.resetModules();
  });

  it("defaults to http://localhost:3000", async () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    jest.resetModules();

    const api = await import("./api");

    expect(api.API_BASE_URL).toBe("http://localhost:3000");
  });

  it("is NEXT_PUBLIC_API_URL when it is set", async () => {
    process.env.NEXT_PUBLIC_API_URL = "https://api.example.test";
    jest.resetModules();

    const api = await import("./api");

    expect(api.API_BASE_URL).toBe("https://api.example.test");
  });
});
