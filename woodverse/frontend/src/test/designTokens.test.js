import { describe, expect, it } from "vitest";
import { colors } from "../styles/design.js";

describe("design tokens", () => {
  // Without DEFAULT, Tailwind silently skips bg-forest and text-forest, which left the
  // main buttons as white text on white.
  it("defines a default forest colour", () => {
    expect(colors.forest.DEFAULT).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
