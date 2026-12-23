import type { Prisma, PrismaClient } from "#generated/client";
import {
  type StudentGradeEntity,
  studentGradeSelect,
} from "#selects/student-grade.select";

export interface CreateStudentGradeInput {
  studentId: string;
  classSubjectId: string;
  academicYearId: string;
  institutionId: string;
  assignmentScore?: number | null | undefined;
  quizScore?: number | null | undefined;
  midExamScore?: number | null | undefined;
  finalExamScore?: number | null | undefined;
  finalScore?: number | null | undefined;
  gradeId?: string | null | undefined;
  remarks?: string | null | undefined;
}
export interface UpdateStudentGradeInput {
  assignmentScore?: number | null | undefined;
  quizScore?: number | null | undefined;
  midExamScore?: number | null | undefined;
  finalExamScore?: number | null | undefined;
  finalScore?: number | null | undefined;
  gradeId?: string | null | undefined;
  remarks?: string | null | undefined;
}
export interface StudentGradeSearchInput {
  search?: string;
  classSubjectId?: string;
  academicYearId?: string;
  studentId?: string;
  institutionId: string;
}
export interface StudentGradePaginationResult {
  data: StudentGradeResponse[];
  meta: {
    totalData: number;
    totalPages: number;
    currentPage: number;
    perPage: number;
  };
}
export interface StudentGradeStats {
  total: number;
  complete: number;
  incomplete: number;
  averageFinalScore: number | null;
}
export type StudentGradeResponse = Omit<
  StudentGradeEntity,
  | "assignmentScore"
  | "quizScore"
  | "midExamScore"
  | "finalExamScore"
  | "finalScore"
> & {
  assignmentScore: number | null;
  quizScore: number | null;
  midExamScore: number | null;
  finalExamScore: number | null;
  finalScore: number | null;
};

export interface AutoGradeWeights {
  assignmentWeight: number;
  quizWeight: number;
  midExamWeight: number;
  finalExamWeight: number;
}
export interface AutoCalculateStudentGradeInput {
  classSubjectId?: string;
  classSubjectIds?: string[];
  academicYearId?: string;
  studentId?: string;
  institutionId: string;
  dryRun?: boolean;
  weights?: AutoGradeWeights;
}
export interface AutoCalculatedStudentBreakdown {
  classSubjectId: string;
  subjectName: string;
  className: string;
  studentId: string;
  studentName: string;
  studentNumber: string;
  assignmentScore: number | null;
  quizScore: number | null;
  midExamScore: number | null;
  finalExamScore: number | null;
  finalScore: number | null;
  gradeId: string | null;
  gradeLabel: string | null;
  completedAssignments: number;
  totalAssignments: number;
  completedExaminations: number;
  totalExaminations: number;
  action: "created" | "updated" | "preview";
  studentGradeId: string | null;
}
export interface AutoCalculateStudentGradeResult {
  classSubjectId: string;
  classSubjectIds: string[];
  academicYearId: string;
  dryRun: boolean;
  weights: AutoGradeWeights;
  processedCount: number;
  createdCount: number;
  updatedCount: number;
  totalAvailableAssignments: number;
  totalAvailableExaminations: number;
  items: AutoCalculatedStudentBreakdown[];
}

type AssessmentCategory = "assignment" | "quiz" | "midExam" | "finalExam";

const DEFAULT_AUTO_GRADE_WEIGHTS: AutoGradeWeights = {
  assignmentWeight: 20,
  quizWeight: 20,
  midExamWeight: 30,
  finalExamWeight: 30,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function classifyAssessmentComponent(
  kind: "assignment" | "examination",
  typeName?: string | null,
  title?: string | null,
): AssessmentCategory {
  const text = `${typeName ?? ""} ${title ?? ""}`.toLowerCase();
  if (/\b(kuis|quiz)\b/.test(text)) return "quiz";
  if (/\b(uts|mid|midterm|tengah\s+semester)\b/.test(text)) return "midExam";
  if (/\b(uas|final|akhir\s+semester)\b/.test(text)) return "finalExam";
  if (kind === "assignment") return "assignment";
  if (/\b(tugas|assignment|praktikum|proyek|project)\b/.test(text)) {
    return "assignment";
  }
  return "finalExam";
}

function normalizeComponentScore(rawScore: unknown, maxScore: unknown): number {
  const numericScore = Number(rawScore);
  if (!Number.isFinite(numericScore)) return 0;
  const max = maxScore == null ? 100 : Number(maxScore);
  const scaled =
    Number.isFinite(max) && max > 0 && max !== 100
      ? (numericScore / max) * 100
      : numericScore;
  return round2(Math.min(100, Math.max(0, scaled)));
}

export class StudentGradeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateStudentGradeInput): Promise<StudentGradeResponse> {
    await this.assertScope(data.classSubjectId, data.institutionId);
    const result = await this.prisma.studentGrades.create({
      data: {
        studentId: data.studentId,
        classSubjectId: data.classSubjectId,
        academicYearId: data.academicYearId,
        ...(data.assignmentScore !== undefined
          ? { assignmentScore: data.assignmentScore }
          : {}),
        ...(data.quizScore !== undefined ? { quizScore: data.quizScore } : {}),
        ...(data.midExamScore !== undefined
          ? { midExamScore: data.midExamScore }
          : {}),
        ...(data.finalExamScore !== undefined
          ? { finalExamScore: data.finalExamScore }
          : {}),
        ...(data.finalScore !== undefined
          ? { finalScore: data.finalScore }
          : {}),
        ...(data.gradeId !== undefined ? { gradeId: data.gradeId } : {}),
        ...(data.remarks !== undefined ? { remarks: data.remarks } : {}),
      },
      select: studentGradeSelect,
    });
    return this.toResponse(result as StudentGradeEntity);
  }

  async findById(
    id: string,
    institutionId: string,
  ): Promise<StudentGradeResponse | null> {
    const result = await this.prisma.studentGrades.findFirst({
      where: this.scope({ id, deletedAt: null }, institutionId),
      select: studentGradeSelect,
    });
    return result ? this.toResponse(result as StudentGradeEntity) : null;
  }
  async findByStudentId(studentId: string, institutionId: string) {
    return this.findMany({ studentId, institutionId });
  }
  async findByClassSubjectId(classSubjectId: string, institutionId: string) {
    return this.findMany({ classSubjectId, institutionId });
  }
  async findByAcademicYearId(academicYearId: string, institutionId: string) {
    return this.findMany({ academicYearId, institutionId });
  }
  async findByUniqueCombination(
    studentId: string,
    classSubjectId: string,
    academicYearId: string,
    institutionId: string,
  ) {
    const result = await this.prisma.studentGrades.findFirst({
      where: this.scope(
        { studentId, classSubjectId, academicYearId, deletedAt: null },
        institutionId,
      ),
      select: studentGradeSelect,
    });
    return result ? this.toResponse(result as StudentGradeEntity) : null;
  }

  async findAll(
    page = 1,
    limit = 10,
    filters: StudentGradeSearchInput,
  ): Promise<StudentGradePaginationResult> {
    const currentPage = Math.max(Math.floor(page || 1), 1);
    const perPage = Math.min(Math.max(Math.floor(limit || 10), 1), 100);
    const search = filters.search?.trim();
    const where = this.scope(
      {
        deletedAt: null,
        ...(filters.classSubjectId
          ? { classSubjectId: filters.classSubjectId }
          : {}),
        ...(filters.academicYearId
          ? { academicYearId: filters.academicYearId }
          : {}),
        ...(filters.studentId ? { studentId: filters.studentId } : {}),
        ...(search
          ? {
              OR: [
                {
                  student: {
                    studentNumber: { contains: search, mode: "insensitive" },
                  },
                },
                {
                  student: {
                    profile: {
                      fullName: { contains: search, mode: "insensitive" },
                    },
                  },
                },
                {
                  classSubject: {
                    subject: {
                      name: { contains: search, mode: "insensitive" },
                    },
                  },
                },
                {
                  classSubject: {
                    class: { name: { contains: search, mode: "insensitive" } },
                  },
                },
                {
                  academicYear: {
                    academic_year: { contains: search, mode: "insensitive" },
                  },
                },
                { grade: { grade: { contains: search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      filters.institutionId,
    );
    const [data, totalData] = await Promise.all([
      this.prisma.studentGrades.findMany({
        where,
        skip: (currentPage - 1) * perPage,
        take: perPage,
        select: studentGradeSelect,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.studentGrades.count({ where }),
    ]);
    return {
      data: data.map((item) => this.toResponse(item as StudentGradeEntity)),
      meta: {
        totalData,
        totalPages: Math.ceil(totalData / perPage),
        currentPage,
        perPage,
      },
    };
  }

  async stats(institutionId: string): Promise<StudentGradeStats> {
    const where = this.scope({ deletedAt: null }, institutionId);
    const [total, incomplete, average] = await Promise.all([
      this.prisma.studentGrades.count({ where }),
      this.prisma.studentGrades.count({
        where: { ...where, finalScore: null },
      }),
      this.prisma.studentGrades.aggregate({
        where,
        _avg: { finalScore: true },
      }),
    ]);
    return {
      total,
      complete: total - incomplete,
      incomplete,
      averageFinalScore:
        average._avg.finalScore == null
          ? null
          : Number(average._avg.finalScore),
    };
  }

  async update(
    id: string,
    institutionId: string,
    data: UpdateStudentGradeInput,
  ): Promise<StudentGradeResponse> {
    const result = await this.prisma.studentGrades.updateMany({
      where: this.scope({ id, deletedAt: null }, institutionId),
      data: {
        ...(data.assignmentScore !== undefined
          ? { assignmentScore: data.assignmentScore }
          : {}),
        ...(data.quizScore !== undefined ? { quizScore: data.quizScore } : {}),
        ...(data.midExamScore !== undefined
          ? { midExamScore: data.midExamScore }
          : {}),
        ...(data.finalExamScore !== undefined
          ? { finalExamScore: data.finalExamScore }
          : {}),
        ...(data.finalScore !== undefined
          ? { finalScore: data.finalScore }
          : {}),
        ...(data.gradeId !== undefined ? { gradeId: data.gradeId } : {}),
        ...(data.remarks !== undefined ? { remarks: data.remarks } : {}),
      },
    });
    if (result.count === 0) throw new Error("Student grade not found");
    const updated = await this.findById(id, institutionId);
    if (!updated) throw new Error("Student grade not found");
    return updated;
  }
  async delete(
    id: string,
    institutionId: string,
  ): Promise<StudentGradeResponse> {
    const result = await this.prisma.studentGrades.updateMany({
      where: this.scope({ id, deletedAt: null }, institutionId),
      data: { deletedAt: new Date() },
    });
    if (result.count === 0) throw new Error("Student grade not found");
    const deleted = await this.prisma.studentGrades.findFirst({
      where: { id },
      select: studentGradeSelect,
    });
    if (!deleted) throw new Error("Student grade not found");
    return this.toResponse(deleted as StudentGradeEntity);
  }

  async autoCalculate(
    input: AutoCalculateStudentGradeInput,
  ): Promise<AutoCalculateStudentGradeResult> {
    const targetClassSubjectIds = Array.from(
      new Set([
        ...(input.classSubjectIds ?? []),
        ...(input.classSubjectId ? [input.classSubjectId] : []),
      ]),
    );
    if (targetClassSubjectIds.length === 0) {
      throw new Error("At least one classSubjectId is required");
    }

    const weights = input.weights ?? DEFAULT_AUTO_GRADE_WEIGHTS;
    const dryRun = Boolean(input.dryRun);
    const gradesMaster = await this.prisma.grades.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        grade: true,
        minimumScore: true,
        maximumScore: true,
      },
    });

    const items: AutoCalculatedStudentBreakdown[] = [];
    let createdCount = 0;
    let updatedCount = 0;
    let totalAvailableAssignments = 0;
    let totalAvailableExaminations = 0;
    let primaryAcademicYearId = input.academicYearId ?? "";

    for (const classSubjectId of targetClassSubjectIds) {
      const classSubject = await this.prisma.classSubjects.findFirst({
        where: {
          id: classSubjectId,
          deleted_at: null,
          class: { institution_id: input.institutionId },
        },
        select: {
          id: true,
          class_id: true,
          academic_year_id: true,
          subject: { select: { name: true } },
          class: { select: { name: true } },
        },
      });
      if (!classSubject) {
        throw new Error("Class subject is outside institution scope");
      }

      const effectiveAcademicYearId =
        input.academicYearId ?? classSubject.academic_year_id;
      if (!primaryAcademicYearId) {
        primaryAcademicYearId = effectiveAcademicYearId;
      }

      const enrolledStudents = await this.prisma.classStudent.findMany({
        where: {
          classId: classSubject.class_id,
          deletedAt: null,
          ...(input.studentId ? { studentId: input.studentId } : {}),
          student: { deletedAt: null },
        },
        select: {
          studentId: true,
          student: {
            select: {
              id: true,
              studentNumber: true,
              profile: { select: { fullName: true } },
            },
          },
        },
      });

      const studentIds = enrolledStudents.map((item) => item.studentId);
      if (studentIds.length === 0) {
        continue;
      }

      const [assignments, examinations] = await Promise.all([
        this.prisma.assignments.findMany({
          where: {
            deleted_at: null,
            module: {
              class_subject_id: classSubjectId,
              deleted_at: null,
            },
          },
          select: {
            id: true,
            title: true,
            max_score: true,
            assignment_type: { select: { name: true } },
            assignmentSubmissions: {
              where: {
                deletedAt: null,
                studentId: { in: studentIds },
              },
              select: { studentId: true, score: true },
            },
          },
        }),
        this.prisma.examinations.findMany({
          where: {
            deletedAt: null,
            classSubjectId,
          },
          select: {
            id: true,
            title: true,
            maximumScore: true,
            examinationType: { select: { name: true } },
            scores: {
              where: {
                deletedAt: null,
                studentId: { in: studentIds },
              },
              select: { studentId: true, score: true },
            },
          },
        }),
      ]);

      totalAvailableAssignments += assignments.length;
      totalAvailableExaminations += examinations.length;

      for (const enrolled of enrolledStudents) {
        const buckets: Record<
          AssessmentCategory,
          {
            score: number;
            completed: boolean;
            kind: "assignment" | "examination";
          }[]
        > = {
          assignment: [],
          quiz: [],
          midExam: [],
          finalExam: [],
        };

        let completedAssignments = 0;
        for (const assignment of assignments) {
          const category = classifyAssessmentComponent(
            "assignment",
            assignment.assignment_type?.name,
            assignment.title,
          );
          const submission = assignment.assignmentSubmissions.find(
            (sub) => sub.studentId === enrolled.studentId && sub.score !== null,
          );
          const completed = Boolean(submission && submission.score !== null);
          if (completed) completedAssignments += 1;
          buckets[category].push({
            score: completed
              ? normalizeComponentScore(submission?.score, assignment.max_score)
              : 0,
            completed,
            kind: "assignment",
          });
        }

        let completedExaminations = 0;
        for (const exam of examinations) {
          const category = classifyAssessmentComponent(
            "examination",
            exam.examinationType?.name,
            exam.title,
          );
          const examScore = exam.scores.find(
            (sc) => sc.studentId === enrolled.studentId && sc.score !== null,
          );
          const completed = Boolean(examScore && examScore.score !== null);
          if (completed) completedExaminations += 1;
          buckets[category].push({
            score: completed
              ? normalizeComponentScore(examScore?.score, exam.maximumScore)
              : 0,
            completed,
            kind: "examination",
          });
        }

        const avgFor = (category: AssessmentCategory): number | null => {
          const list = buckets[category];
          if (list.length === 0) return null;
          const total = list.reduce((sum, entry) => sum + entry.score, 0);
          return round2(total / list.length);
        };

        const assignmentScore = avgFor("assignment");
        const quizScore = avgFor("quiz");
        const midExamScore = avgFor("midExam");
        const finalExamScore = avgFor("finalExam");

        const activeComponents = (
          [
            { score: assignmentScore, weight: weights.assignmentWeight },
            { score: quizScore, weight: weights.quizWeight },
            { score: midExamScore, weight: weights.midExamWeight },
            { score: finalExamScore, weight: weights.finalExamWeight },
          ] as const
        ).filter(
          (item): item is { score: number; weight: number } =>
            item.score !== null,
        );

        let finalScore: number | null = null;
        if (activeComponents.length > 0) {
          const activeWeightSum = activeComponents.reduce(
            (sum, item) => sum + item.weight,
            0,
          );
          if (activeWeightSum > 0) {
            const weightedSum = activeComponents.reduce(
              (sum, item) => sum + item.score * item.weight,
              0,
            );
            finalScore = round2(weightedSum / activeWeightSum);
          } else {
            const simpleSum = activeComponents.reduce(
              (sum, item) => sum + item.score,
              0,
            );
            finalScore = round2(simpleSum / activeComponents.length);
          }
        }

        const matchedGrade =
          finalScore === null
            ? undefined
            : gradesMaster.find((g) => {
                const min = g.minimumScore == null ? 0 : Number(g.minimumScore);
                const max =
                  g.maximumScore == null ? 100 : Number(g.maximumScore);
                return finalScore >= min && finalScore <= max;
              });

        let action: "created" | "updated" | "preview" = "preview";
        let studentGradeId: string | null = null;

        if (!dryRun) {
          const existing = await this.findByUniqueCombination(
            enrolled.studentId,
            classSubjectId,
            effectiveAcademicYearId,
            input.institutionId,
          );
          if (existing) {
            const updated = await this.update(
              existing.id,
              input.institutionId,
              {
                assignmentScore,
                quizScore,
                midExamScore,
                finalExamScore,
                finalScore,
                gradeId: matchedGrade?.id ?? null,
              },
            );
            action = "updated";
            studentGradeId = updated.id;
            updatedCount += 1;
          } else {
            const created = await this.create({
              studentId: enrolled.studentId,
              classSubjectId,
              academicYearId: effectiveAcademicYearId,
              institutionId: input.institutionId,
              assignmentScore,
              quizScore,
              midExamScore,
              finalExamScore,
              finalScore,
              gradeId: matchedGrade?.id ?? null,
              remarks: "Dihitung otomatis dari tugas & ujian",
            });
            action = "created";
            studentGradeId = created.id;
            createdCount += 1;
          }
        }

        items.push({
          classSubjectId,
          subjectName: classSubject.subject?.name ?? "-",
          className: classSubject.class?.name ?? "-",
          studentId: enrolled.studentId,
          studentName: enrolled.student.profile?.fullName ?? "-",
          studentNumber: enrolled.student.studentNumber,
          assignmentScore,
          quizScore,
          midExamScore,
          finalExamScore,
          finalScore,
          gradeId: matchedGrade?.id ?? null,
          gradeLabel: matchedGrade?.grade ?? null,
          completedAssignments,
          totalAssignments: assignments.length,
          completedExaminations,
          totalExaminations: examinations.length,
          action,
          studentGradeId,
        });
      }
    }

    return {
      classSubjectId: targetClassSubjectIds[0] ?? "",
      classSubjectIds: targetClassSubjectIds,
      academicYearId: primaryAcademicYearId,
      dryRun,
      weights,
      processedCount: items.length,
      createdCount,
      updatedCount,
      totalAvailableAssignments,
      totalAvailableExaminations,
      items,
    };
  }

  async syncByModuleId(moduleId: string, studentId?: string): Promise<void> {
    if (!this.prisma?.modules?.findFirst) return;
    const mod = await this.prisma.modules.findFirst({
      where: { id: moduleId, deleted_at: null },
      select: {
        class_subject: {
          select: {
            id: true,
            academic_year_id: true,
            deleted_at: true,
            class: { select: { institution_id: true } },
          },
        },
      },
    });
    const cs = mod?.class_subject;
    const institutionId = cs?.class?.institution_id;
    if (!cs || cs.deleted_at || !institutionId) return;

    await this.autoCalculate({
      classSubjectId: cs.id,
      academicYearId: cs.academic_year_id,
      ...(studentId ? { studentId } : {}),
      institutionId,
      dryRun: false,
    });
  }

  async syncByAssignmentId(
    assignmentId: string,
    studentId?: string,
  ): Promise<void> {
    if (!this.prisma?.assignments?.findFirst) return;
    const assignment = await this.prisma.assignments.findFirst({
      where: { id: assignmentId },
      select: { module_id: true },
    });
    if (!assignment?.module_id) return;
    await this.syncByModuleId(assignment.module_id, studentId);
  }

  private async findMany(filters: {
    studentId?: string;
    classSubjectId?: string;
    academicYearId?: string;
    institutionId: string;
  }): Promise<StudentGradeResponse[]> {
    const data = await this.prisma.studentGrades.findMany({
      where: this.scope(
        {
          ...(filters.studentId ? { studentId: filters.studentId } : {}),
          ...(filters.classSubjectId
            ? { classSubjectId: filters.classSubjectId }
            : {}),
          ...(filters.academicYearId
            ? { academicYearId: filters.academicYearId }
            : {}),
          deletedAt: null,
        },
        filters.institutionId,
      ),
      select: studentGradeSelect,
      orderBy: { createdAt: "desc" },
    });
    return data.map((item) => this.toResponse(item as StudentGradeEntity));
  }
  private async assertScope(classSubjectId: string, institutionId: string) {
    const relation = await this.prisma.classSubjects.findFirst({
      where: {
        id: classSubjectId,
        deleted_at: null,
        class: { institution_id: institutionId },
      },
      select: { id: true },
    });
    if (!relation)
      throw new Error("Student grade is outside institution scope");
  }
  private scope(
    where: Prisma.StudentGradesWhereInput,
    institutionId: string,
  ): Prisma.StudentGradesWhereInput {
    return {
      ...where,
      classSubject: { class: { institution_id: institutionId } },
    };
  }
  private toResponse(item: StudentGradeEntity): StudentGradeResponse {
    return {
      ...item,
      assignmentScore:
        item.assignmentScore == null ? null : Number(item.assignmentScore),
      quizScore: item.quizScore == null ? null : Number(item.quizScore),
      midExamScore:
        item.midExamScore == null ? null : Number(item.midExamScore),
      finalExamScore:
        item.finalExamScore == null ? null : Number(item.finalExamScore),
      finalScore: item.finalScore == null ? null : Number(item.finalScore),
    };
  }
}
