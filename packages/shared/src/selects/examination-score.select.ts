import type { Prisma } from "#generated/client";

export const examinationScoreSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,

  examinationId: true,
  studentId: true,
  score: true,
  notes: true,
  gradedBy: true,
  gradedAt: true,
  grader: {
    select: {
      id: true,
      email: true,
      profile: {
        select: {
          id: true,
          fullName: true,
        },
      },
    },
  },
  student: {
    select: {
      id: true,
      studentNumber: true,
      profile: {
        select: {
          id: true,
          fullName: true,
        },
      },
    },
  },
  examination: {
    select: {
      id: true,
      title: true,
      examinationDate: true,
      maximumScore: true,
      examinationType: {
        select: {
          id: true,
          name: true,
        },
      },
      classSubject: {
        select: {
          id: true,
          class: {
            select: {
              id: true,
              name: true,
              institution_id: true,
            },
          },
          subject: {
            select: {
              id: true,
              name: true,
            },
          },
          academic_year: {
            select: {
              id: true,
              academic_year: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ExaminationScoresSelect;

export type ExaminationScoreSelectType = typeof examinationScoreSelect;

export type ExaminationScoreEntity = Prisma.ExaminationScoresGetPayload<{
  select: ExaminationScoreSelectType;
}>;
