import { describe, expect, it } from "vitest";
import { parseDirectoryValue } from "../pages/admin/AdminDirectoryPage";

describe("parseDirectoryValue", () => {
  it("does not read the K in LKR as thousands", () => {
    expect(parseDirectoryValue("LKR 61,000")).toBe(61000);
  });

  it("still expands shortened amounts", () => {
    expect(parseDirectoryValue("LKR 1.2M")).toBe(1200000);
    expect(parseDirectoryValue("LKR 340K")).toBe(340000);
  });
});
