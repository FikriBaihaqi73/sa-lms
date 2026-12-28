import type { Prisma } from "#generated/client";

export const examinationTaskSubmissionListSelect = {
  id: true,
  examinationTaskId: true,
  studentId: true,
  status: true,
  autoScore: true,
  manualScore: true,
  totalScore: true,
  maxScore: true,
  percentageScore: true,
  submittedAt: true,
  gradedAt: true,
  gradedBy: true,
  feedback: true,
  createdAt: true,
  updatedAt: true,
  student: {
    select: {
      id: true,
      studentNumber: true,
      profile: {
        select: {
          fullName: true,
        },
      },
    },
  },
  grader: {
    select: {
      id: true,
      email: true,
      profile: {
        select: {
          fullName: true,
        },
      },
    },
  },
  _count: {
    select: {
      answers: {
        where: {
          deletedAt: null,
          requiresManualGrading: true,
          isManuallyGraded: false,
        },
      },
    },
  },
} satisfies Prisma.ExaminationTaskSubmissionsSelect;

export const examinationTaskSubmissionDetailSelect = {
  ...examinationTaskSubmissionListSelect,
  answers: {
    where: { deletedAt: null },
    orderBy: { question: { sortOrder: "asc" } },
    select: {
      id: true,
      questionId: true,
      selectedOptionIds: true,
      textAnswer: true,
      isCorrect: true,
      earnedPoints: true,
      requiresManualGrading: true,
      isManuallyGraded: true,
      graderNotes: true,
      question: {
        select: {
          id: true,
          questionType: true,
          prompt: true,
          description: true,
          points: true,
          sortOrder: true,
          options: {
            where: { deletedAt: null },
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              label: true,
              isCorrect: true,
              sortOrder: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ExaminationTaskSubmissionsSelect;

export type ExaminationTaskSubmissionListSelectEntity =
  Prisma.ExaminationTaskSubmissionsGetPayload<{
    select: typeof examinationTaskSubmissionListSelect;
  }>;

export type ExaminationTaskSubmissionDetailSelectEntity =
  Prisma.ExaminationTaskSubmissionsGetPayload<{
    select: typeof examinationTaskSubmissionDetailSelect;
  }>;
