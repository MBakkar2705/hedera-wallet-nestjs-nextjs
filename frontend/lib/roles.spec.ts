import { hasWriterRole } from "./roles";
import { fakeToken } from "./test-utils";

const tokenWith = (roles: unknown) => fakeToken({ realm_access: { roles } });

describe("hasWriterRole", () => {
  it("sees the writer role", () => {
    expect(hasWriterRole(tokenWith(["offline_access", "writer"]))).toBe(true);
  });

  it("does not give it to a reader", () => {
    expect(hasWriterRole(tokenWith(["reader"]))).toBe(false);
  });

  it("reads the claims written in base64url", () => {
    const token = fakeToken({
      name: "??????",
      realm_access: { roles: ["writer"] },
    });

    expect(token).toContain("_");
    expect(hasWriterRole(token)).toBe(true);
  });

  it.each([
    ["no role at all", fakeToken({})],
    ["roles that are not a list", tokenWith("writer")],
    ["claims that are not an object", fakeToken([])],
    ["a text that is not a token", "not-a-real-token"],
    ["a part that cannot be decoded", "a.%%%.c"],
    ["an empty text", ""],
  ])("says no to %s", (_label, token) => {
    expect(hasWriterRole(token)).toBe(false);
  });
});
