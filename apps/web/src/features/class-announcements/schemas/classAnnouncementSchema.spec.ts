import { classAnnouncementSchema } from "./classAnnouncementSchema";
import { describe, expect, it } from "vitest";

describe("classAnnouncementSchema", () => {
  it("accepts valid title and optional content", () => {
    expect(classAnnouncementSchema.safeParse({ classId: "11111111-1111-4111-8111-111111111111", title: " Jadwal ujian ", content: "" }).success).toBe(true);
  });
  it("rejects missing class, blank title and titles over 200 characters", () => {
    expect(classAnnouncementSchema.safeParse({ classId: "", title: "Valid" }).success).toBe(false);
    expect(classAnnouncementSchema.safeParse({ classId: "11111111-1111-4111-8111-111111111111", title: "  " }).success).toBe(false);
    expect(classAnnouncementSchema.safeParse({ classId: "11111111-1111-4111-8111-111111111111", title: "x".repeat(201) }).success).toBe(false);
  });
});
