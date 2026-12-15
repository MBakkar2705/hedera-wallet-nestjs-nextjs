import { watchLeaks } from "./test-utils";

const SECRET = "not-a-real-private-key";
const CONSOLE_METHODS = ["log", "info", "warn", "error", "debug"] as const;

// Each test leaks in one place only, and the other places stay clean. If
// expectNoLeak throws, it is because of this place.
afterEach(() => {
  jest.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = "account=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  window.history.replaceState(null, "", "/");
});

describe("watchLeaks", () => {
  describe("when nothing leaks", () => {
    it("lets the check pass", () => {
      const leaks = watchLeaks();

      expect(() => leaks.expectNoLeak(SECRET)).not.toThrow();
    });

    it("lets the check pass when the console gets other text", () => {
      const leaks = watchLeaks();

      console.log("hello");
      console.error(new Error("Something else failed."));

      expect(() => leaks.expectNoLeak(SECRET)).not.toThrow();
    });

    it("does not fail on an object that refers to itself", () => {
      const leaks = watchLeaks();
      const loop: { self?: unknown } = {};
      loop.self = loop;

      console.log(loop);

      expect(() => leaks.expectNoLeak(SECRET)).not.toThrow();
    });
  });

  describe("when something leaks", () => {
    it("sees a value in localStorage", () => {
      const leaks = watchLeaks();

      window.localStorage.setItem("account", SECRET);

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });

    it("sees a value in localStorage, even if it is not the secret", () => {
      const leaks = watchLeaks();

      window.localStorage.setItem("account", "0.0.5");

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });

    it("sees a value in sessionStorage", () => {
      const leaks = watchLeaks();

      window.sessionStorage.setItem("account", SECRET);

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });

    it("sees a cookie", () => {
      const leaks = watchLeaks();

      document.cookie = `account=${SECRET}`;

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });

    it("sees the secret in the URL", () => {
      const leaks = watchLeaks();

      window.history.pushState(null, "", `/?key=${SECRET}`);

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });

    it.each(CONSOLE_METHODS)("sees the secret in console.%s", (method) => {
      const leaks = watchLeaks();

      console[method](SECRET);

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });

    it("sees the secret inside an object given to the console", () => {
      const leaks = watchLeaks();

      console.log({ account: { privateKey: SECRET } });

      expect(() => leaks.expectNoLeak(SECRET)).toThrow();
    });
  });

  it("gives the console back when the mocks are restored", () => {
    watchLeaks();
    expect(jest.isMockFunction(console.log)).toBe(true);

    jest.restoreAllMocks();

    expect(jest.isMockFunction(console.log)).toBe(false);
  });
});
