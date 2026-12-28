import type { PrismaClient } from "#generated/client";
import { StudentGradeRepository } from "./student-grade.repository";

describe("StudentGradeRepository", () => {
  const response = {
    id: "sg-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    studentId: "student-1",
    classSubjectId: "cs-1",
    academicYearId: "ay-1",
    assignmentScore: 80,
    quizScore: null,
    midExamScore: 75,
    finalExamScore: 90,
    finalScore: 82.5,
    gradeId: "grade-a",
    remarks: null,
    student: {
      id: "student-1",
      studentNumber: "STD-1",
      profile: { fullName: "Siswa Satu" },
    },
    classSubject: {
      id: "cs-1",
      class: { id: "class-1", name: "Kelas 1" },
      subject: { id: "sub-1", name: "Matematika" },
      academic_year: { id: "ay-1", academic_year: "2026/2027" },
    },
    academicYear: { id: "ay-1", academic_year: "2026/2027" },
    grade: {
      id: "grade-a",
      grade: "A",
      minimumScore: 80,
      maximumScore: 100,
      description: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    },
  };
  const setup = () => {
    const prisma = {
      classSubjects: { findFirst: jest.fn().mockResolvedValue({ id: "cs-1" }) },
      studentGrades: {
        create: jest.fn().mockResolvedValue(response),
        findFirst: jest.fn().mockResolvedValue(response),
        findMany: jest.fn().mockResolvedValue([response]),
        count: jest.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0),
        aggregate: jest.fn().mockResolvedValue({ _avg: { finalScore: 82.5 } }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    } as unknown as PrismaClient;
    return { prisma, repository: new StudentGradeRepository(prisma) };
  };

  it("scopes reads by institution and normalizes Decimal scores", async () => {
    const { prisma, repository } = setup();
    const result = await repository.findById("sg-1", "inst-1");
    expect(result?.finalScore).toBe(82.5);
    expect(prisma.studentGrades.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "sg-1",
          deletedAt: null,
          classSubject: { class: { institution_id: "inst-1" } },
        },
      }),
    );
  });
  it("filters list and clamps pagination to the supported range", async () => {
    const { prisma, repository } = setup();
    await repository.findAll(0, 1000, {
      institutionId: "inst-1",
      classSubjectId: "cs-1",
      academicYearId: "ay-1",
      studentId: "student-1",
      search: "Siswa",
    });
    expect(prisma.studentGrades.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 100 }),
    );
  });
  it("returns scoped stats", async () => {
    const { prisma, repository } = setup();
    const result = await repository.stats("inst-1");
    expect(result).toEqual({
      total: 1,
      complete: 1,
      incomplete: 0,
      averageFinalScore: 82.5,
    });
    expect(prisma.studentGrades.aggregate).toHaveBeenCalled();
  });
  it("checks scope before create", async () => {
    const { prisma, repository } = setup();
    await repository.create({
      studentId: "student-1",
      classSubjectId: "cs-1",
      academicYearId: "ay-1",
      institutionId: "inst-1",
      finalScore: 100,
    });
    expect(prisma.classSubjects.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "cs-1",
          deleted_at: null,
          class: { institution_id: "inst-1" },
        },
      }),
    );
  });
  it("soft deletes only an in-scope record", async () => {
    const { prisma, repository } = setup();
    await repository.delete("sg-1", "inst-1");
    expect(prisma.studentGrades.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "sg-1",
          deletedAt: null,
          classSubject: { class: { institution_id: "inst-1" } },
        },
      }),
    );
  });

  it("auto-calculates scores from available assignments and exams (including unsubmitted ones) in dryRun mode", async () => {
    const prisma = {
      classSubjects: {
        findFirst: jest.fn().mockResolvedValue({
          id: "cs-1",
          class_id: "class-1",
          academic_year_id: "ay-1",
        }),
      },
      classStudent: {
        findMany: jest.fn().mockResolvedValue([
          {
            studentId: "student-1",
            student: {
              id: "student-1",
              studentNumber: "001",
              profile: { fullName: "Budi" },
            },
          },
        ]),
      },
      assignments: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "a-1",
            title: "Tugas 1",
            max_score: 50,
            assignment_type: { name: "Tugas" },
            assignmentSubmissions: [{ studentId: "student-1", score: 40 }],
          },
          {
            id: "a-2",
            title: "Tugas 2",
            max_score: 100,
            assignment_type: { name: "Tugas" },
            assignmentSubmissions: [],
          },
        ]),
      },
      examinations: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "e-1",
            title: "Kuis 1",
            maximumScore: 100,
            examinationType: { name: "Kuis" },
            scores: [{ studentId: "student-1", score: 80 }],
          },
          {
            id: "e-2",
            title: "UTS",
            maximumScore: 100,
            examinationType: { name: "UTS" },
            scores: [{ studentId: "student-1", score: 90 }],
          },
          {
            id: "e-3",
            title: "UAS",
            maximumScore: 100,
            examinationType: { name: "UAS" },
            scores: [{ studentId: "student-1", score: 100 }],
          },
        ]),
      },
      grades: {
        findMany: jest.fn().mockResolvedValue([
          { id: "grade-a", grade: "A", minimumScore: 80, maximumScore: 100 },
          { id: "grade-b", grade: "B", minimumScore: 70, maximumScore: 79.99 },
        ]),
      },
      studentGrades: {
        findFirst: jest.fn(),
        create: jest.fn(),
      },
    } as unknown as PrismaClient;

    const repository = new StudentGradeRepository(prisma);
    const result = await repository.autoCalculate({
      classSubjectId: "cs-1",
      institutionId: "inst-1",
      dryRun: true,
    });

    // Tugas 1: 40/50 -> 80, Tugas 2: belum dikerjakan -> 0 => avg = 40
    // Kuis: 80, UTS: 90, UAS: 100
    // Final: 40*0.2 + 80*0.2 + 90*0.3 + 100*0.3 = 8 + 16 + 27 + 30 = 81 -> Grade A
    expect(result.dryRun).toBe(true);
    expect(result.processedCount).toBe(1);
    expect(result.createdCount).toBe(0);
    expect(result.items[0]).toEqual(
      expect.objectContaining({
        studentId: "student-1",
        assignmentScore: 40,
        quizScore: 80,
        midExamScore: 90,
        finalExamScore: 100,
        finalScore: 81,
        gradeId: "grade-a",
        gradeLabel: "A",
        completedAssignments: 1,
        totalAssignments: 2,
        completedExaminations: 3,
        totalExaminations: 3,
        action: "preview",
      }),
    );
    expect(prisma.studentGrades.create).not.toHaveBeenCalled();
  });

  it("persists created student grades when dryRun is false", async () => {
    const prisma = {
      classSubjects: {
        findFirst: jest.fn().mockResolvedValue({
          id: "cs-1",
          class_id: "class-1",
          academic_year_id: "ay-1",
        }),
      },
      classStudent: {
        findMany: jest.fn().mockResolvedValue([
          {
            studentId: "student-1",
            student: {
              id: "student-1",
              studentNumber: "001",
              profile: { fullName: "Budi" },
            },
          },
        ]),
      },
      assignments: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "a-1",
            title: "Tugas 1",
            max_score: 100,
            assignment_type: { name: "Tugas" },
            assignmentSubmissions: [{ studentId: "student-1", score: 85 }],
          },
        ]),
      },
      examinations: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      grades: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { id: "grade-a", grade: "A", minimumScore: 80, maximumScore: 100 },
          ]),
      },
      studentGrades: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue(response),
      },
    } as unknown as PrismaClient;

    const repository = new StudentGradeRepository(prisma);
    const result = await repository.autoCalculate({
      classSubjectId: "cs-1",
      institutionId: "inst-1",
      dryRun: false,
    });

    expect(result.createdCount).toBe(1);
    expect(result.updatedCount).toBe(0);
    expect(result.items[0]?.action).toBe("created");
    expect(prisma.studentGrades.create).toHaveBeenCalled();
  });

  it("syncByAssignmentId resolves module and calls autoCalculate for the student", async () => {
    const prisma = {
      assignments: {
        findFirst: jest.fn().mockResolvedValue({ module_id: "mod-1" }),
      },
      modules: {
        findFirst: jest.fn().mockResolvedValue({
          class_subject: {
            id: "cs-1",
            academic_year_id: "ay-1",
            deleted_at: null,
            class: { institution_id: "inst-1" },
          },
        }),
      },
    } as unknown as PrismaClient;

    const repository = new StudentGradeRepository(prisma);
    const autoCalcSpy = jest
      .spyOn(repository, "autoCalculate")
      .mockResolvedValue({} as never);

    await repository.syncByAssignmentId("ass-1", "stu-1");

    expect(autoCalcSpy).toHaveBeenCalledWith({
      classSubjectId: "cs-1",
      academicYearId: "ay-1",
      studentId: "stu-1",
      institutionId: "inst-1",
      dryRun: false,
    });
  });
});
