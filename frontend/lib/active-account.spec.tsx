import { act, renderHook } from "@testing-library/react";
import {
  ActiveAccountProvider,
  INACTIVITY_LIMIT_MINUTES,
  useActiveAccount,
} from "./active-account";

const LIMIT_MS = INACTIVITY_LIMIT_MINUTES * 60 * 1000;

const ACCOUNT = { accountId: "0.0.5", privateKey: "not-a-real-private-key" };
const OTHER = { accountId: "0.0.6", privateKey: "not-another-real-key" };

function setup() {
  return renderHook(() => useActiveAccount(), {
    wrapper: ActiveAccountProvider,
  });
}

function wait(ms: number): void {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
}

function fire(event: Event): void {
  act(() => {
    window.dispatchEvent(event);
  });
}

// The function that was given to addEventListener for an event type.
function listener(spy: jest.SpyInstance, type: string): unknown {
  return spy.mock.calls.find(([name]) => name === type)?.[1];
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("ActiveAccountProvider", () => {
  it("starts without an account", () => {
    const { result } = setup();

    expect(result.current.account).toBeNull();
  });

  it("keeps the account that is activated", () => {
    const { result } = setup();

    act(() => result.current.activate(ACCOUNT));

    expect(result.current.account).toEqual(ACCOUNT);
  });

  it("replaces the account when another one is activated", () => {
    const { result } = setup();

    act(() => result.current.activate(ACCOUNT));
    act(() => result.current.activate(OTHER));

    expect(result.current.account).toEqual(OTHER);
  });

  it("forgets the account", () => {
    const { result } = setup();
    act(() => result.current.activate(ACCOUNT));

    act(() => result.current.forget());

    expect(result.current.account).toBeNull();
  });

  it("keeps the account in memory only", () => {
    const address = window.location.href;
    const { result } = setup();

    act(() => result.current.activate(ACCOUNT));

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");
    expect(window.location.href).toBe(address);
  });
});

describe("inactivity", () => {
  it("is 5 minutes", () => {
    expect(INACTIVITY_LIMIT_MINUTES).toBe(5);
  });

  it("forgets the account when the limit is reached", () => {
    const { result } = setup();
    act(() => result.current.activate(ACCOUNT));

    wait(LIMIT_MS - 1);
    expect(result.current.account).toEqual(ACCOUNT);

    wait(1);
    expect(result.current.account).toBeNull();
  });

  const events: [string, () => Event][] = [
    ["a click", () => new Event("pointerdown")],
    ["a key press", () => new KeyboardEvent("keydown", { key: "a" })],
  ];

  it.each(events)("restarts the countdown after %s", (_name, makeEvent) => {
    const { result } = setup();
    act(() => result.current.activate(ACCOUNT));

    wait(LIMIT_MS - 1000);
    fire(makeEvent());
    wait(LIMIT_MS - 1000);
    expect(result.current.account).toEqual(ACCOUNT);

    wait(1000);
    expect(result.current.account).toBeNull();
  });

  it("does not restart the countdown for another event", () => {
    const { result } = setup();
    act(() => result.current.activate(ACCOUNT));

    wait(LIMIT_MS - 1000);
    fire(new Event("pointermove"));
    wait(1000);

    expect(result.current.account).toBeNull();
  });

  it("restarts the countdown when another account is activated", () => {
    const { result } = setup();
    act(() => result.current.activate(ACCOUNT));

    wait(LIMIT_MS - 1000);
    act(() => result.current.activate(OTHER));
    wait(LIMIT_MS - 1000);
    expect(result.current.account).toEqual(OTHER);

    wait(1000);
    expect(result.current.account).toBeNull();
  });

  it("removes its listeners when the account is forgotten", () => {
    const add = jest.spyOn(window, "addEventListener");
    const remove = jest.spyOn(window, "removeEventListener");
    const { result } = setup();

    act(() => result.current.activate(ACCOUNT));
    const click = listener(add, "pointerdown");
    const key = listener(add, "keydown");
    expect(click).toEqual(expect.any(Function));
    expect(key).toEqual(expect.any(Function));

    act(() => result.current.forget());

    expect(remove).toHaveBeenCalledWith("pointerdown", click);
    expect(remove).toHaveBeenCalledWith("keydown", key);
  });

  it("removes its listeners when the page is closed", () => {
    const add = jest.spyOn(window, "addEventListener");
    const remove = jest.spyOn(window, "removeEventListener");
    const { result, unmount } = setup();
    act(() => result.current.activate(ACCOUNT));

    unmount();

    expect(remove).toHaveBeenCalledWith(
      "pointerdown",
      listener(add, "pointerdown"),
    );
    expect(remove).toHaveBeenCalledWith("keydown", listener(add, "keydown"));
  });
});

describe("useActiveAccount", () => {
  it("throws outside of the provider", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useActiveAccount())).toThrow(
      "useActiveAccount must be used inside ActiveAccountProvider.",
    );
  });
});
