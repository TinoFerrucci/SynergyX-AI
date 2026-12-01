import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("resolves conflicting Tailwind utilities, keeping the last one", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-red", "text-blue")).toBe("text-blue");
  });

  it("ignores falsy values and keeps unrelated classes", () => {
    expect(cn("rounded-lg", false, null, undefined, "font-medium")).toBe(
      "rounded-lg font-medium"
    );
  });

  it("accepts arrays and conditional object maps", () => {
    expect(cn(["flex", "items-center"], { hidden: false, "gap-2": true })).toBe(
      "flex items-center gap-2"
    );
  });
});
