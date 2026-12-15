import { ROLES_KEY } from "../auth/roles.decorator";
import { ExaminationScoreController } from "./examination-score.controller";

jest.mock("../prisma/prisma.service", () => ({
  PrismaService: class PrismaService {},
}));

describe("ExaminationScoreController", () => {
  it("restricts every score endpoint to admin", () => {
    expect(Reflect.getMetadata(ROLES_KEY, ExaminationScoreController)).toEqual([
      "admin",
    ]);
  });

  it("exposes the summary and participant handlers", () => {
    expect(
      typeof ExaminationScoreController.prototype.findExaminationSummaries,
    ).toBe("function");
    expect(
      typeof ExaminationScoreController.prototype.findExaminationParticipants,
    ).toBe("function");
  });
});
