/** @jest-environment node */
import {
  describeBalance,
  describeUnits,
  formatTokenAmount,
} from "./token-amount";

describe("formatTokenAmount", () => {
  it("returns the units unchanged when the token has no decimals", () => {
    expect(formatTokenAmount("150", 0)).toBe("150");
  });

  it("puts the decimal point before the last decimals", () => {
    expect(formatTokenAmount("150", 2)).toBe("1.50");
    expect(formatTokenAmount("100", 2)).toBe("1.00");
  });

  it("pads with zeros when there are fewer digits than decimals", () => {
    expect(formatTokenAmount("5", 2)).toBe("0.05");
    expect(formatTokenAmount("0", 2)).toBe("0.00");
    expect(formatTokenAmount("1", 1)).toBe("0.1");
    expect(formatTokenAmount("1", 18)).toBe(`0.${"0".repeat(17)}1`);
  });

  it("keeps a large amount exact", () => {
    expect(formatTokenAmount("12345678901234567890", 8)).toBe(
      "123456789012.34567890",
    );
    expect(formatTokenAmount("123456789012345678901234567890", 8)).toBe(
      "1234567890123456789012.34567890",
    );
  });

  it("returns null when the amount is not a string of digits", () => {
    for (const text of ["", "abc", "1.5", "-1", " 1", "1 ", "1e3"]) {
      expect(formatTokenAmount(text, 2)).toBeNull();
    }
  });
});

describe("describeBalance", () => {
  it("gives the units and the decimals", () => {
    expect(describeBalance("150", 2)).toBe("150 units \u00b7 2 decimals");
  });

  it("uses the singular for 1", () => {
    expect(describeBalance("1", 1)).toBe("1 unit \u00b7 1 decimal");
    expect(describeBalance("1", 0)).toBe("1 unit \u00b7 0 decimals");
  });

  it("says that the decimals are unknown when they are null", () => {
    expect(describeBalance("150", null)).toBe("decimals unknown");
  });
});

describe("describeUnits", () => {
  it("says that the decimals are unknown when they are null", () => {
    expect(describeUnits(null, "ABC", "150")).toBe(
      "The decimals of this token are unknown: the amount is in the smallest unit of the token.",
    );
  });

  it("tells how many units make a token and what the amount is worth", () => {
    expect(describeUnits(2, "ABC", "150")).toBe(
      "This token has 2 decimals: 1 token = 100 units. If you send 150 units, it corresponds to 1.50 ABC.",
    );
  });

  it("uses the singular for 1 decimal, 1 unit and 1 token", () => {
    expect(describeUnits(1, "ABC", "1")).toBe(
      "This token has 1 decimal: 1 token = 10 units. If you send 1 unit, it corresponds to 0.1 ABC.",
    );
    expect(describeUnits(0, "ABC", "5")).toBe(
      "This token has 0 decimals: 1 token = 1 unit. If you send 5 units, it corresponds to 5 ABC.",
    );
  });

  it("ignores spaces and leading zeros in the amount typed", () => {
    const expected = describeUnits(2, "ABC", "150");
    expect(describeUnits(2, "ABC", " 0150 ")).toBe(expected);
    expect(describeUnits(2, "ABC", "000150")).toBe(expected);
  });

  it("keeps a single zero", () => {
    expect(describeUnits(2, "ABC", "000")).toBe(
      "This token has 2 decimals: 1 token = 100 units. If you send 0 units, it corresponds to 0.00 ABC.",
    );
  });

  it("keeps a very large amount exact", () => {
    expect(describeUnits(8, "ABC", "123456789012345678901234567890")).toBe(
      "This token has 8 decimals: 1 token = 100000000 units. If you send 123456789012345678901234567890 units, it corresponds to 1234567890123456789012.34567890 ABC.",
    );
  });

  it("gives only the base line when the amount is not a whole number", () => {
    const base = "This token has 2 decimals: 1 token = 100 units.";
    for (const text of ["", "abc", "1.5", "-5"]) {
      expect(describeUnits(2, "ABC", text)).toBe(base);
    }
  });
});
