/// <reference types="jest" />

import type { PrismaClient } from "#generated/client";
import { examinationScoreSelect } from "#selects/examination-score.select";
import { ExaminationScoreRepository } from "./examination-score.repository";

describe("ExaminationScoreRepository", () => {
  const findMany = jest.fn();
  const findFirst = jest.fn();
  const create = jest.fn();
  const update = jest.fn();

  const mockPrisma = {
    examinationScores: {
      findMany,
      findFirst,
      create,
      update,
    },
  } as unknown as PrismaClient;

  let repository: ExaminationScoreRepository;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new ExaminationScoreRepository(mockPrisma);
  });

  it("findAll returns non-deleted examination scores ordered by updatedAt desc", async () => {
    findMany.mockResolvedValue([]);

    await repository.findAll();

    expect(findMany).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
      },
      select: examinationScoreSelect,
      orderBy: [{ updatedAt: "desc" }],
    });
  });

  it("findAll scopes results by institutionId when provided", async () => {
    findMany.mockResolvedValue([]);

    await repository.findAll("inst-1");

    expect(findMany).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        examination: {
          classSubject: {
            class: {
              institution_id: "inst-1",
            },
          },
        },
      },
      select: examinationScoreSelect,
      orderBy: [{ updatedAt: "desc" }],
    });
  });
});
