import { describe, it, expect } from "vitest";
import { formatLakhs, formatRupees } from "./price";

describe("price format", () => {
  it("uses full rupees with Indian grouping", () => {
    expect(formatRupees(38000)).toBe("₹ 38,000/-");
    expect(formatRupees(105000)).toBe("₹ 1,05,000/-");
    expect(formatRupees(340)).toBe("₹ 340/-");
  });
  it("converts lakhs without float noise", () => {
    expect(formatLakhs(0.38)).toBe("₹ 38,000/-");
    expect(formatLakhs(1.05)).toBe("₹ 1,05,000/-");
  });
});
