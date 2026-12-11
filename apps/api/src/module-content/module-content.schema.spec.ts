import {
  CreateModuleContentSchema,
  UpdateModuleContentSchema,
} from "@repo/shared/schemas/module-content.schema";

const validChapter = {
  moduleId: "e44d5c19-fb10-48e2-b13c-29a39a2ff11a",
  title: "Bab 1",
  contentType: "Teks",
};

describe("Module content type validation", () => {
  it("trims the required label before returning it", () => {
    expect(
      CreateModuleContentSchema.parse({
        ...validChapter,
        contentType: "  Worksheet  ",
      }).contentType,
    ).toBe("Worksheet");
  });

  it("rejects blank and longer than 50 character labels on create and update", () => {
    expect(
      CreateModuleContentSchema.safeParse({
        ...validChapter,
        contentType: "   ",
      }).success,
    ).toBe(false);
    expect(
      CreateModuleContentSchema.safeParse({
        ...validChapter,
        contentType: "x".repeat(51),
      }).success,
    ).toBe(false);
    expect(
      UpdateModuleContentSchema.safeParse({ contentType: " " }).success,
    ).toBe(false);
    expect(
      UpdateModuleContentSchema.safeParse({ contentType: "x".repeat(51) })
        .success,
    ).toBe(false);
  });

  it("keeps the existing content type values valid", () => {
    for (const contentType of ["text", "video", "pdf", "link", "document"]) {
      expect(
        CreateModuleContentSchema.safeParse({ ...validChapter, contentType })
          .success,
      ).toBe(true);
    }
  });
});
