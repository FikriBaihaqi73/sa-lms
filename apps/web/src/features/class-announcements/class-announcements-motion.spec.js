import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const motionStyles = readFileSync(
  "src/features/class-announcements/class-announcements.css",
  "utf8",
);

describe("class announcement motion", () => {
  it("keeps page, dialog, and new-card motion within the requested durations", () => {
    expect(motionStyles).toContain("class-announcement-enter 260ms ease-out");
    expect(motionStyles).toContain(
      "class-announcement-dialog-open 260ms ease-out",
    );
    expect(motionStyles).toContain(
      "class-announcement-dialog-close 220ms ease-out",
    );
    expect(motionStyles).toContain(
      "class-announcement-card-enter 280ms ease-out",
    );
    expect(motionStyles).toContain(
      "class-announcement-ring-highlight 1200ms ease-out",
    );
  });

  it("disables motion when the user prefers reduced motion", () => {
    expect(motionStyles).toContain("prefers-reduced-motion: reduce");
    expect(motionStyles).toContain("animation: none");
  });
});
