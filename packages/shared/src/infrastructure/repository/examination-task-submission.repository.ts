import type { ExaminationTaskQuestionEntity } from "#entities/examination-task.entity";
import type {
  ExaminationTaskSubmissionDetail,
  ExaminationTaskSubmissionListItem,
} from "#entities/examination-task-submission.entity";
import type {
  ExaminationTaskSubmissionStatus,
  Prisma,
  PrismaClient,
} from "#generated/client";
import { StudentGradeRepository } from "#infrastructure/repository/student-grade.repository";
import {
  type ExaminationTaskSubmissionDetailSelectEntity,
  type ExaminationTaskSubmissionListSelectEntity,
  examinationTaskSubmissionDetailSelect,
  examinationTaskSubmissionListSelect,
} from "#selects/examination-task-submission.select";
import {
  type ExaminationTaskAnswerInput,
  gradeExaminationTask,
} from "#services/examination-task-grader";

export interface ExaminationTaskSubmissionSearchInput {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  status?: ExaminationTaskSubmissionStatus | undefined;
}

export interface ExaminationTaskSubmissionStats {
  total: number;
  pendingManualGrading: number;
  graded: number;
  averagePercentageScore: number | null;
}

export interface ExaminationTaskSubmissionPaginationResult {
  data: ExaminationTaskSubmissionListItem[];
  meta: {
    totalData: number;
    totalPages: number;
    currentPage: number;
    perPage: number;
  };
  stats: ExaminationTaskSubmissionStats;
}

export interface SubmitExaminationTaskInput {
  examinationTaskId: string;
  studentId: string;
  questions: ExaminationTaskQuestionEntity[];
  answers: ExaminationTaskAnswerInput[];
}

export interface ManualEssayGradeInput {
  questionId: string;
  earnedPoints: number;
  graderNotes?: string | null | undefined;
}

export interface GradeExaminationTaskSubmissionInput {
  submissionId: string;
  gradedBy: string;
  grades: ManualEssayGradeInput[];
  feedback?: string | null | undefined;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export class ExaminationTaskSubmissionRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAllByTask(
    examinationTaskId: string,
    institutionId: string,
    query: ExaminationTaskSubmissionSearchInput = {},
  ): Promise<ExaminationTaskSubmissionPaginationResult> {
    const currentPage = Math.max(Math.floor(query.page || 1), 1);
    const perPage = Math.min(Math.max(Math.floor(query.limit || 10), 1), 100);
    const search = query.search?.trim();

    const baseScope: Prisma.ExaminationTaskSubmissionsWhereInput = {
      deletedAt: null,
      examinationTaskId,
      examinationTask: {
        deletedAt: null,
        examination: {
          deletedAt: null,
          classSubject: { class: { institution_id: institutionId } },
        },
      },
    };

    const where: Prisma.ExaminationTaskSubmissionsWhereInput = {
      ...baseScope,
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            student: {
              OR: [
                { studentNumber: { contains: search, mode: "insensitive" } },
                {
                  profile: {
                    fullName: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            },
          }
        : {}),
    };

    const [rows, totalData, total, pendingManualGrading, graded, avgAgg] =
      await Promise.all([
        this.prisma.examinationTaskSubmissions.findMany({
          where,
          skip: (currentPage - 1) * perPage,
          take: perPage,
          select: examinationTaskSubmissionListSelect,
          orderBy: { submittedAt: "desc" },
        }),
        this.prisma.examinationTaskSubmissions.count({ where }),
        this.prisma.examinationTaskSubmissions.count({ where: baseScope }),
        this.prisma.examinationTaskSubmissions.count({
          where: { ...baseScope, status: "pending_manual_grading" },
        }),
        this.prisma.examinationTaskSubmissions.count({
          where: { ...baseScope, status: "graded" },
        }),
        this.prisma.examinationTaskSubmissions.aggregate({
          where: { ...baseScope, status: "graded" },
          _avg: { percentageScore: true },
        }),
      ]);

    const avgRaw = avgAgg._avg.percentageScore;
    return {
      data: rows.map((row) => this.toListResponse(row)),
      meta: {
        totalData,
        totalPages: Math.ceil(totalData / perPage),
        currentPage,
        perPage,
      },
      stats: {
        total,
        pendingManualGrading,
        graded,
        averagePercentageScore: avgRaw == null ? null : round2(Number(avgRaw)),
      },
    };
  }

  async findById(
    submissionId: string,
    institutionId: string,
    examinationTaskId?: string,
  ): Promise<ExaminationTaskSubmissionDetail | null> {
    const result = await this.prisma.examinationTaskSubmissions.findFirst({
      where: {
        id: submissionId,
        deletedAt: null,
        ...(examinationTaskId ? { examinationTaskId } : {}),
        examinationTask: {
          deletedAt: null,
          examination: {
            deletedAt: null,
            classSubject: { class: { institution_id: institutionId } },
          },
        },
      },
      select: examinationTaskSubmissionDetailSelect,
    });
    return result ? this.toDetailResponse(result) : null;
  }

  async submitAndAutoGrade(
    input: SubmitExaminationTaskInput,
  ): Promise<ExaminationTaskSubmissionDetail> {
    const gradeResult = gradeExaminationTask(input.questions, input.answers);
    const answerInputMap = new Map(
      input.answers.map((item) => [item.questionId, item]),
    );
    const resultByQuestionId = new Map(
      gradeResult.questionResults.map((item) => [item.questionId, item]),
    );

    const allAutoGraded = gradeResult.manualGradingCount === 0;
    const now = new Date();

    const submission = await this.prisma.$transaction(async (transaction) => {
      const existing = await transaction.examinationTaskSubmissions.findUnique({
        where: {
          examinationTaskId_studentId: {
            examinationTaskId: input.examinationTaskId,
            studentId: input.studentId,
          },
        },
        select: { id: true },
      });

      const saved = existing
        ? await transaction.examinationTaskSubmissions.update({
            where: { id: existing.id },
            data: {
              deletedAt: null,
              status: allAutoGraded ? "graded" : "pending_manual_grading",
              autoScore: gradeResult.earnedPoints,
              manualScore: 0,
              totalScore: gradeResult.earnedPoints,
              maxScore: gradeResult.totalPoints,
              percentageScore: gradeResult.percentageScore,
              submittedAt: now,
              gradedAt: allAutoGraded ? now : null,
            },
            select: { id: true },
          })
        : await transaction.examinationTaskSubmissions.create({
            data: {
              examinationTaskId: input.examinationTaskId,
              studentId: input.studentId,
              status: allAutoGraded ? "graded" : "pending_manual_grading",
              autoScore: gradeResult.earnedPoints,
              manualScore: 0,
              totalScore: gradeResult.earnedPoints,
              maxScore: gradeResult.totalPoints,
              percentageScore: gradeResult.percentageScore,
              submittedAt: now,
              gradedAt: allAutoGraded ? now : null,
            },
            select: { id: true },
          });

      await transaction.examinationTaskAnswers.deleteMany({
        where: { submissionId: saved.id },
      });

      if (input.questions.length > 0) {
        await transaction.examinationTaskAnswers.createMany({
          data: input.questions.map((question) => {
            const rawAnswer = answerInputMap.get(question.id);
            const evaluated = resultByQuestionId.get(question.id);
            return {
              submissionId: saved.id,
              questionId: question.id,
              selectedOptionIds: Array.from(
                new Set(rawAnswer?.selectedOptionIds ?? []),
              ),
              textAnswer: rawAnswer?.textAnswer ?? null,
              isCorrect: evaluated?.isCorrect ?? null,
              earnedPoints: evaluated?.earnedPoints ?? 0,
              requiresManualGrading: evaluated?.requiresManualGrading ?? false,
              isManuallyGraded: false,
            };
          }),
        });
      }

      return transaction.examinationTaskSubmissions.findUniqueOrThrow({
        where: { id: saved.id },
        select: examinationTaskSubmissionDetailSelect,
      });
    });

    return this.toDetailResponse(submission);
  }

  async gradeManualAnswers(
    input: GradeExaminationTaskSubmissionInput,
  ): Promise<ExaminationTaskSubmissionDetail> {
    const updated = await this.prisma.$transaction(async (transaction) => {
      const existingAnswers = await transaction.examinationTaskAnswers.findMany(
        {
          where: { submissionId: input.submissionId, deletedAt: null },
          select: {
            id: true,
            questionId: true,
            requiresManualGrading: true,
            question: { select: { points: true } },
          },
        },
      );

      const answerByQuestionId = new Map(
        existingAnswers.map((ans) => [ans.questionId, ans]),
      );

      for (const gradeItem of input.grades) {
        const answer = answerByQuestionId.get(gradeItem.questionId);
        if (!answer) {
          throw new Error(
            `Jawaban untuk soal ${gradeItem.questionId} tidak ditemukan.`,
          );
        }
        const maxPoints = Number(answer.question.points);
        if (gradeItem.earnedPoints < 0 || gradeItem.earnedPoints > maxPoints) {
          throw new Error(
            `Poin esai harus berada di antara 0 dan ${maxPoints}.`,
          );
        }

        await transaction.examinationTaskAnswers.update({
          where: { id: answer.id },
          data: {
            earnedPoints: gradeItem.earnedPoints,
            isManuallyGraded: true,
            ...(gradeItem.graderNotes !== undefined && {
              graderNotes: gradeItem.graderNotes,
            }),
          },
        });
      }

      const refreshedAnswers =
        await transaction.examinationTaskAnswers.findMany({
          where: { submissionId: input.submissionId, deletedAt: null },
          select: {
            earnedPoints: true,
            requiresManualGrading: true,
            isManuallyGraded: true,
            question: { select: { points: true } },
          },
        });

      let autoScore = 0;
      let manualScore = 0;
      let maxScore = 0;
      let allManualGraded = true;

      for (const ans of refreshedAnswers) {
        maxScore += Number(ans.question.points);
        const earned = Number(ans.earnedPoints);
        if (ans.requiresManualGrading) {
          manualScore += earned;
          if (!ans.isManuallyGraded) {
            allManualGraded = false;
          }
        } else {
          autoScore += earned;
        }
      }

      const roundedAuto = round2(autoScore);
      const roundedManual = round2(manualScore);
      const roundedTotal = round2(roundedAuto + roundedManual);
      const roundedMax = round2(maxScore);
      const percentageScore =
        roundedMax > 0 ? round2((roundedTotal / roundedMax) * 100) : 0;

      return transaction.examinationTaskSubmissions.update({
        where: { id: input.submissionId },
        data: {
          autoScore: roundedAuto,
          manualScore: roundedManual,
          totalScore: roundedTotal,
          maxScore: roundedMax,
          percentageScore,
          status: allManualGraded ? "graded" : "pending_manual_grading",
          gradedAt: allManualGraded ? new Date() : null,
          gradedBy: input.gradedBy,
          ...(input.feedback !== undefined && { feedback: input.feedback }),
        },
        select: examinationTaskSubmissionDetailSelect,
      });
    });

    return this.toDetailResponse(updated);
  }

  /**
   * Synchronizes a student's graded examination task submissions to ExaminationScores
   * and recalculates StudentGrades so results appear directly on the Nilai Siswa page.
   */
  async syncToExaminationAndStudentGrades(
    examinationId: string,
    studentId: string,
    institutionId: string,
    gradedBy: string,
  ): Promise<{ examinationScore: number; studentGradeSynced: boolean }> {
    const examination = await this.prisma.examinations.findFirst({
      where: {
        id: examinationId,
        deletedAt: null,
        classSubject: { class: { institution_id: institutionId } },
      },
      select: {
        id: true,
        maximumScore: true,
        classSubjectId: true,
        classSubject: {
          select: {
            academic_year_id: true,
          },
        },
      },
    });
    if (!examination) {
      return { examinationScore: 0, studentGradeSynced: false };
    }

    const gradedSubmissions =
      await this.prisma.examinationTaskSubmissions.findMany({
        where: {
          deletedAt: null,
          studentId,
          status: "graded",
          examinationTask: {
            deletedAt: null,
            examinationId,
          },
        },
        select: {
          totalScore: true,
          maxScore: true,
          percentageScore: true,
        },
      });

    if (gradedSubmissions.length === 0) {
      return { examinationScore: 0, studentGradeSynced: false };
    }

    const totalEarned = gradedSubmissions.reduce(
      (sum, item) => sum + Number(item.totalScore),
      0,
    );
    const totalMax = gradedSubmissions.reduce(
      (sum, item) => sum + Number(item.maxScore),
      0,
    );
    const aggregatedPercentage =
      totalMax > 0
        ? round2((totalEarned / totalMax) * 100)
        : round2(
            gradedSubmissions.reduce(
              (sum, item) => sum + Number(item.percentageScore),
              0,
            ) / gradedSubmissions.length,
          );

    const examMax =
      examination.maximumScore != null
        ? Number(examination.maximumScore)
        : null;
    const examinationScoreValue =
      examMax && examMax > 0
        ? round2((aggregatedPercentage / 100) * examMax)
        : aggregatedPercentage;

    await this.prisma.examinationScores.upsert({
      where: {
        examinationId_studentId: {
          examinationId,
          studentId,
        },
      },
      update: {
        deletedAt: null,
        score: examinationScoreValue,
        gradedBy,
        gradedAt: new Date(),
        notes: "Sinkronisasi otomatis dari hasil pengerjaan tugas ujian",
      },
      create: {
        examinationId,
        studentId,
        score: examinationScoreValue,
        gradedBy,
        gradedAt: new Date(),
        notes: "Sinkronisasi otomatis dari hasil pengerjaan tugas ujian",
      },
    });

    if (!examination.classSubjectId || !examination.classSubject) {
      return {
        examinationScore: aggregatedPercentage,
        studentGradeSynced: false,
      };
    }

    const studentGradeRepo = new StudentGradeRepository(this.prisma);
    await studentGradeRepo.autoCalculate({
      classSubjectId: examination.classSubjectId,
      academicYearId: examination.classSubject.academic_year_id,
      studentId,
      institutionId,
      dryRun: false,
    });

    return {
      examinationScore: examinationScoreValue,
      studentGradeSynced: true,
    };
  }

  private toListResponse(
    row: ExaminationTaskSubmissionListSelectEntity,
  ): ExaminationTaskSubmissionListItem {
    const { _count, ...rest } = row;
    return {
      ...rest,
      autoScore: Number(row.autoScore),
      manualScore: Number(row.manualScore),
      totalScore: Number(row.totalScore),
      maxScore: Number(row.maxScore),
      percentageScore: Number(row.percentageScore),
      pendingManualCount: _count.answers,
    };
  }

  private toDetailResponse(
    row: ExaminationTaskSubmissionDetailSelectEntity,
  ): ExaminationTaskSubmissionDetail {
    const { _count, answers, ...rest } = row;
    return {
      ...rest,
      autoScore: Number(row.autoScore),
      manualScore: Number(row.manualScore),
      totalScore: Number(row.totalScore),
      maxScore: Number(row.maxScore),
      percentageScore: Number(row.percentageScore),
      pendingManualCount: _count.answers,
      answers: answers.map((answer) => ({
        ...answer,
        earnedPoints: Number(answer.earnedPoints),
        question: {
          ...answer.question,
          points: Number(answer.question.points),
        },
      })),
    };
  }
}
