import type { PrismaClient } from "#generated/client";
import { ModuleContentRepository } from "./module-content.repository";

describe("ModuleContentRepository institution scope", () => {
  const moduleContent = {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  };
  const repository = new ModuleContentRepository({
    moduleContent,
  } as unknown as PrismaClient);

  beforeEach(() => jest.clearAllMocks());

  it("scopes chapter lookup to an active module in the institution", async () => {
    moduleContent.findFirst.mockResolvedValue(null);
    await repository.findById("chapter-1", "inst-1");
    expect(moduleContent.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "chapter-1",
          deletedAt: null,
          module: {
            deleted_at: null,
            class_subject: { class: { institution_id: "inst-1" } },
          },
        },
      }),
    );
  });

  it("scopes chapter lists to the institution", async () => {
    moduleContent.findMany.mockResolvedValue([]);
    moduleContent.count.mockResolvedValue(0);
    await repository.findAll(1, 10, { institution_id: "inst-1" });
    expect(moduleContent.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          deletedAt: null,
          module: {
            deleted_at: null,
            class_subject: { class: { institution_id: "inst-1" } },
          },
        },
      }),
    );
  });
});
