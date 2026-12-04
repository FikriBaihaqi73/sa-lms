import type { Prisma } from "#generated/client";

export const examinationTaskSelect = {
  id: true,
  examinationId: true,
  assignmentTypeId: true,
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
  assignmentType: {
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

export type ExaminationTaskSelectEntity = Prisma.ExaminationTasksGetPayload<{
  select: typeof examinationTaskSelect;
}>;
