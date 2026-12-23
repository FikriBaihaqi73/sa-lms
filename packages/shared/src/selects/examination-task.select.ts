import type { Prisma } from "#generated/client";

const examinationTaskBaseSelect = {
  id: true,
  examinationId: true,
  examinationTypeId: true,
  title: true,
  instructions: true,
  fileId: true,
  scheduledAt: true,
  dueDate: true,
  durationMinutes: true,
  maximumScore: true,
  isPublished: true,
  createdBy: true,
  updatedBy: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  examinationType: {
    where: { deleted_at: null },
    select: {
      id: true,
      name: true,
    },
  },
  file: {
    select: {
      id: true,
      originalName: true,
      fileName: true,
      filePath: true,
      fileExtension: true,
      mimeType: true,
      fileSize: true,
    },
  },
  examination: {
    select: {
      id: true,
      title: true,
      examinationDate: true,
      classSubject: {
        select: {
          id: true,
          class: { select: { id: true, name: true, institution_id: true } },
          subject: { select: { id: true, name: true } },
          academic_year: { select: { id: true, academic_year: true } },
        },
      },
    },
  },
} satisfies Prisma.ExaminationTasksSelect;

export const examinationTaskListSelect = {
  ...examinationTaskBaseSelect,
  _count: {
    select: {
      questions: { where: { deletedAt: null } },
    },
  },
} satisfies Prisma.ExaminationTasksSelect;

export const examinationTaskSelect = {
  ...examinationTaskBaseSelect,
  questions: {
    where: { deletedAt: null },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      questionType: true,
      prompt: true,
      description: true,
      isRequired: true,
      allowOther: true,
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
} satisfies Prisma.ExaminationTasksSelect;

export type ExaminationTaskSelectEntity = Prisma.ExaminationTasksGetPayload<{
  select: typeof examinationTaskSelect;
}>;

export type ExaminationTaskListSelectEntity =
  Prisma.ExaminationTasksGetPayload<{
    select: typeof examinationTaskListSelect;
  }>;
