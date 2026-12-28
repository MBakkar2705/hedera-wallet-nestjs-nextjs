/** @jest-environment node */

import { NextRequest } from "next/server";
import { API_BASE_URL } from "@/lib/api";
import { AUTH_AUTHORITY } from "@/lib/auth-config";
import { proxy } from "./proxy";

const POLICY_HEADER = "Content-Security-Policy";
// Next.js hands the headers of the request to the page under this name.
const REQUEST_POLICY_HEADER = "x-middleware-request-content-security-policy";

// The directives that do not depend on the request or on the environment.
const FIXED_DIRECTIVES = [
  "default-src 'self'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

// Runs the proxy for one request and returns what it sent back.
function run() {
  return proxy(new NextRequest("http://localhost:3000/accounts"));
}

function policyOf(response = run()) {
  return response.headers.get(POLICY_HEADER) ?? "";
}

// One directive of the policy, with its name, for example "script-src 'self'".
function directive(policy: string, name: string) {
  return policy.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";
}

function nonceIn(text: string) {
  return /'nonce-([^']+)'/.exec(text)?.[1];
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("proxy", () => {
  it("sets the Content-Security-Policy header of the response", () => {
    expect(policyOf()).toContain("default-src 'self'");
  });

  it.each(FIXED_DIRECTIVES)("sets the directive %s", (expected) => {
    expect(policyOf().split("; ")).toContain(expected);
  });

  it("only allows the application, the API and Keycloak to be called", () => {
    expect(directive(policyOf(), "connect-src")).toBe(
      `connect-src 'self' ${API_BASE_URL} ${new URL(AUTH_AUTHORITY).origin}`,
    );
  });

  it("uses a new nonce for each request", () => {
    const nonces = new Set<string | undefined>();
    for (let request = 0; request < 20; request++) {
      nonces.add(nonceIn(directive(policyOf(), "script-src")));
    }

    expect(nonces.size).toBe(20);
    for (const nonce of nonces) {
      expect(nonce).toMatch(/^[A-Za-z0-9+/]+=*$/);
    }
  });

  it("uses the same nonce for the scripts and the styles", () => {
    const policy = policyOf();

    const scriptNonce = nonceIn(directive(policy, "script-src"));
    const styleNonce = nonceIn(directive(policy, "style-src"));

    expect(scriptNonce).toBeDefined();
    expect(styleNonce).toBe(scriptNonce);
  });

  it("gives the policy to the page in the headers of the request", () => {
    const response = run();

    const forwarded = response.headers.get(REQUEST_POLICY_HEADER);

    expect(forwarded).toBe(policyOf(response));
  });

  describe("outside development", () => {
    it("does not allow eval or inline scripts", () => {
      const scripts = directive(policyOf(), "script-src");

      expect(scripts).toContain("'strict-dynamic'");
      expect(scripts).not.toContain("'unsafe-eval'");
      expect(scripts).not.toContain("'unsafe-inline'");
    });

    it("only allows the styles that carry the nonce", () => {
      const styles = directive(policyOf(), "style-src");

      expect(styles).toMatch(/^style-src 'self' 'nonce-[^']+'$/);
      expect(styles).not.toContain("'unsafe-inline'");
    });
  });

  describe("in development", () => {
    beforeEach(() => {
      jest.replaceProperty(process.env, "NODE_ENV", "development");
    });

    it("allows eval, which the development server needs", () => {
      const scripts = directive(policyOf(), "script-src");

      expect(scripts).toContain("'unsafe-eval'");
      expect(scripts).toContain("'strict-dynamic'");
    });

    it("allows inline styles instead of the nonce", () => {
      expect(directive(policyOf(), "style-src")).toBe(
        "style-src 'self' 'unsafe-inline'",
      );
    });
  });
});
