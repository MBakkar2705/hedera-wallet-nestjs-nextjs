/** @jest-environment node */
import { API_BASE_URL } from "./api";
import {
  createTopic,
  getMessages,
  sendMessage,
  TOPIC_ID_PATTERN,
} from "./topics";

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

describe("TOPIC_ID_PATTERN", () => {
  it.each(["0.0.1", "0.0.11527294"])("accepts %s", (id) => {
    expect(TOPIC_ID_PATTERN.test(id)).toBe(true);
  });

  it.each(["", "0.0", "0.0.1.2", "a.b.c"])("refuses %j", (id) => {
    expect(TOPIC_ID_PATTERN.test(id)).toBe(false);
  });
});

describe("createTopic", () => {
  it("posts the memo", async () => {
    answer({ topicId: "0.0.9", memo: "demo" }, 201);

    await expect(createTopic("demo")).resolves.toEqual({
      topicId: "0.0.9",
      memo: "demo",
    });

    expect(sent()).toEqual({
      url: `${API_BASE_URL}/topics`,
      method: "POST",
      headers: JSON_HEADERS,
      body: { memo: "demo" },
    });
  });

  it.each([
    ["no memo", undefined],
    ["an empty memo", ""],
  ])("posts an empty object for %s", async (_name, memo) => {
    answer({ topicId: "0.0.9" }, 201);

    await createTopic(memo);

    expect(sent().body).toEqual({});
  });
});

describe("sendMessage", () => {
  it("posts the message to the topic", async () => {
    const message = {
      topicId: "0.0.9",
      message: "hello",
      transactionId: "0.0.5@1.2",
      createdAt: "2026-12-14T00:00:00.000Z",
    };
    answer(message, 201);

    await expect(sendMessage("0.0.9", "hello")).resolves.toEqual(message);

    expect(sent()).toEqual({
      url: `${API_BASE_URL}/topics/0.0.9/messages`,
      method: "POST",
      headers: JSON_HEADERS,
      body: { message: "hello" },
    });
  });

  it("encodes the ID in the path", async () => {
    answer({});

    await sendMessage("0.0.9/x", "hello");

    expect(sent().url).toBe(`${API_BASE_URL}/topics/0.0.9%2Fx/messages`);
  });
});

describe("getMessages", () => {
  it("gets the messages of the topic, without a body", async () => {
    answer([]);

    await expect(getMessages("0.0.9")).resolves.toEqual([]);

    expect(sent()).toEqual({ url: `${API_BASE_URL}/topics/0.0.9/messages` });
  });

  it("encodes the ID in the path", async () => {
    answer([]);

    await getMessages("0.0.9/x");

    expect(sent().url).toBe(`${API_BASE_URL}/topics/0.0.9%2Fx/messages`);
  });
});
