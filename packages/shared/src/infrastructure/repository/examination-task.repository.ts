import type {
  ExaminationTask,
  ExaminationTaskListItem,
} from "#entities/examination-task.entity";
import type {
  ExaminationTaskQuestionType as ExaminationTaskQuestionTypeValue,
  Prisma,
  PrismaClient,
} from "#generated/client";
import {
  type ExaminationTaskListSelectEntity,
  type ExaminationTaskSelectEntity,
  examinationTaskListSelect,
  examinationTaskSelect,
} from "#selects/examination-task.select";

export interface ExaminationTaskQuestionOptionInput {
  label: string;
  isCorrect?: boolean | undefined;
}

export interface ExaminationTaskQuestionInput {
  questionType: ExaminationTaskQuestionTypeValue;
  prompt: string;
  description?: string | null | undefined;
  isRequired?: boolean | undefined;
  allowOther?: boolean | undefined;
  points?: number | undefined;
  options?: ExaminationTaskQuestionOptionInput[] | undefined;
}

export interface CreateExaminationTaskInput {
  createdBy: string;
  examinationId: string;
  examinationTypeId?: string | null;
  title: string;
  instructions?: string | null;
  fileId?: string | null;
  scheduledAt?: Date | null;
  dueDate?: Date | null;
  durationMinutes?: number | null;
  maximumScore?: number | null;
  isPublished?: boolean;
  questions?: ExaminationTaskQuestionInput[] | undefined;
}

export interface UpdateExaminationTaskInput {
  updatedBy?: string;
  examinationTypeId?: string | null;
  title?: string;
  instructions?: string | null;
  fileId?: string | null;
  scheduledAt?: Date | null;
  dueDate?: Date | null;
  durationMinutes?: number | null;
  maximumScore?: number | null;
  isPublished?: boolean;
  questions?: ExaminationTaskQuestionInput[] | undefined;
}

export interface ExaminationTaskSearchInput {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  isPublished?: boolean | undefined;
  examinationTypeId?: string | undefined;
}

export interface ExaminationTaskStats {
  total: number;
  published: number;
  draft: number;
}

export interface ExaminationTaskPaginationResult {
  data: ExaminationTaskListItem[];
  meta: {
    totalData: number;
    totalPages: number;
    currentPage: number;
    perPage: number;
  };
  stats: ExaminationTaskStats;
}

export class ExaminationTaskRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findAllByExamination(
    examinationId: string,
    institutionId: string,
    query: ExaminationTaskSearchInput = {},
  ): Promise<ExaminationTaskPaginationResult> {
    const currentPage = Math.max(Math.floor(query.page || 1), 1);
    const perPage = Math.min(Math.max(Math.floor(query.limit || 10), 1), 100);
    const search = query.search?.trim();

    const baseScope: Prisma.ExaminationTasksWhereInput = {
      deletedAt: null,
      examinationId,
      examination: {
        deletedAt: null,
        classSubject: { class: { institution_id: institutionId } },
      },
    };

    const where: Prisma.ExaminationTasksWhereInput = {
      ...baseScope,
      ...(query.isPublished !== undefined
        ? { isPublished: query.isPublished }
        : {}),
      ...(query.examinationTypeId
        ? { examinationTypeId: query.examinationTypeId }
        : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { instructions: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [data, totalData, total, published, draft] = await Promise.all([
      this.prisma.examinationTasks.findMany({
        where,
        skip: (currentPage - 1) * perPage,
        take: perPage,
        select: examinationTaskListSelect,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.examinationTasks.count({ where }),
      this.prisma.examinationTasks.count({ where: baseScope }),
      this.prisma.examinationTasks.count({
        where: { ...baseScope, isPublished: true },
      }),
      this.prisma.examinationTasks.count({
        where: { ...baseScope, isPublished: false },
      }),
    ]);

    return {
      data: data.map((item) => this.toListResponse(item)),
      meta: {
        totalData,
        totalPages: Math.ceil(totalData / perPage),
        currentPage,
        perPage,
      },
      stats: { total, published, draft },
    };
  }

  async findById(
    id: string,
    institutionId: string,
    examinationId?: string,
  ): Promise<ExaminationTask | null> {
    const result = await this.prisma.examinationTasks.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(examinationId ? { examinationId } : {}),
        examination: {
          deletedAt: null,
          classSubject: { class: { institution_id: institutionId } },
        },
      },
      select: examinationTaskSelect,
    });
    return result ? this.toResponse(result) : null;
  }

  async create(data: CreateExaminationTaskInput): Promise<ExaminationTask> {
    const resolvedMaximumScore =
      data.maximumScore !== undefined
        ? data.maximumScore
        : data.questions !== undefined
          ? data.questions.length > 0
            ? data.questions.reduce((sum, q) => sum + (q.points ?? 0), 0)
            : null
          : undefined;
    const result = await this.prisma.$transaction(async (transaction) => {
      const task = await transaction.examinationTasks.create({
        data: {
          ...this.taskCreateData({
            ...data,
            ...(resolvedMaximumScore !== undefined && {
              maximumScore: resolvedMaximumScore,
            }),
          }),
          ...(data.questions !== undefined && {
            questions: {
              create: data.questions.map((question, index) =>
                this.questionCreateData(question, index),
              ),
            },
          }),
        },
        select: examinationTaskSelect,
      });
      return task;
    });
    return this.toResponse(result);
  }

  private activeRecord(id: string, institutionId: string) {
    return {
      id,
      deletedAt: null,
      examination: {
        deletedAt: null,
        classSubject: { class: { institution_id: institutionId } },
      },
    };
  }

  async update(
    id: string,
    institutionId: string,
    data: UpdateExaminationTaskInput,
  ): Promise<ExaminationTask> {
    const resolvedMaximumScore =
      data.maximumScore !== undefined
        ? data.maximumScore
        : data.questions !== undefined
          ? data.questions.length > 0
            ? data.questions.reduce((sum, q) => sum + (q.points ?? 0), 0)
            : null
          : undefined;
    const result = await this.prisma.$transaction(async (transaction) => {
      await transaction.examinationTasks.update({
        where: this.activeRecord(id, institutionId),
        data: this.taskUpdateData({
          ...data,
          ...(resolvedMaximumScore !== undefined && {
            maximumScore: resolvedMaximumScore,
          }),
        }),
      });

      if (data.questions !== undefined) {
        const activeQuestions =
          await transaction.examinationTaskQuestions.findMany({
            where: { examinationTaskId: id, deletedAt: null },
            select: { id: true },
          });
        const questionIds = activeQuestions.map((question) => question.id);
        if (questionIds.length > 0) {
          await transaction.examinationTaskQuestionOptions.updateMany({
            where: { questionId: { in: questionIds }, deletedAt: null },
            data: { deletedAt: new Date() },
          });
        }
        await transaction.examinationTaskQuestions.updateMany({
          where: { examinationTaskId: id, deletedAt: null },
          data: { deletedAt: new Date() },
        });
        for (const [index, question] of data.questions.entries()) {
          await transaction.examinationTaskQuestions.create({
            data: {
              ...this.questionCreateData(question, index),
              examinationTask: { connect: { id } },
            },
          });
        }
      }

      return transaction.examinationTasks.findUniqueOrThrow({
        where: this.activeRecord(id, institutionId),
        select: examinationTaskSelect,
      });
    });
    return this.toResponse(result);
  }

  async togglePublish(
    id: string,
    institutionId: string,
    isPublished: boolean,
    updatedBy?: string,
  ): Promise<ExaminationTask> {
    const result = await this.prisma.examinationTasks.update({
      where: this.activeRecord(id, institutionId),
      data: {
        isPublished,
        ...(updatedBy !== undefined && {
          updater: { connect: { id: updatedBy } },
        }),
      },
      select: examinationTaskSelect,
    });
    return this.toResponse(result);
  }

  async softDelete(
    id: string,
    institutionId: string,
    updatedBy?: string,
  ): Promise<ExaminationTask> {
    const result = await this.prisma.examinationTasks.update({
      where: this.activeRecord(id, institutionId),
      data: {
        deletedAt: new Date(),
        ...(updatedBy !== undefined && {
          updater: { connect: { id: updatedBy } },
        }),
      },
      select: examinationTaskSelect,
    });
    return this.toResponse(result);
  }

  private toResponse(task: ExaminationTaskSelectEntity): ExaminationTask {
    return {
      ...task,
      maximumScore:
        task.maximumScore == null ? null : Number(task.maximumScore),
      file: task.file
        ? {
            ...task.file,
            fileSize:
              task.file.fileSize == null ? null : Number(task.file.fileSize),
          }
        : null,
      questions: (task.questions ?? []).map((question) => ({
        ...question,
        points: Number(question.points ?? 0),
      })),
    };
  }

  private toListResponse(
    task: ExaminationTaskListSelectEntity,
  ): ExaminationTaskListItem {
    return {
      ...task,
      maximumScore:
        task.maximumScore == null ? null : Number(task.maximumScore),
      file: task.file
        ? {
            ...task.file,
            fileSize:
              task.file.fileSize == null ? null : Number(task.file.fileSize),
          }
        : null,
      questionCount: task._count.questions,
    };
  }

  private taskCreateData(
    data: CreateExaminationTaskInput,
  ): Prisma.ExaminationTasksCreateInput {
    return {
      examination: { connect: { id: data.examinationId } },
      creator: { connect: { id: data.createdBy } },
      ...(data.examinationTypeId
        ? {
            examinationType: { connect: { id: data.examinationTypeId } },
          }
        : {}),
      title: data.title,
      ...(data.instructions !== undefined && {
        instructions: data.instructions,
      }),
      ...(data.fileId ? { file: { connect: { id: data.fileId } } } : {}),
      ...(data.scheduledAt !== undefined && { scheduledAt: data.scheduledAt }),
      ...(data.dueDate !== undefined && { dueDate: data.dueDate }),
      ...(data.durationMinutes !== undefined && {
        durationMinutes: data.durationMinutes,
      }),
      ...(data.maximumScore !== undefined && {
        maximumScore: data.maximumScore,
      }),
      isPublished: data.isPublished ?? false,
    };
  }

  private taskUpdateData(
    data: UpdateExaminationTaskInput,
  ): Prisma.ExaminationTasksUpdateInput {
    return {
      ...(data.updatedBy !== undefined && {
        updater: { connect: { id: data.updatedBy } },
      }),
      ...(data.examinationTypeId !== undefined && {
        examinationType:
          data.examinationTypeId === null
            ? { disconnect: true }
            : { connect: { id: data.examinationTypeId } },
      }),
      ...(data.title !== undefined && { title: data.title }),
      ...(data.instructions !== undefined && {
        instructions: data.instructions,
      }),
      ...(data.fileId !== undefined && {
        file:
          data.fileId === null
            ? { disconnect: true }
            : { connect: { id: data.fileId } },
      }),
      ...(data.scheduledAt !== undefined && { scheduledAt: data.scheduledAt }),
      ...(data.dueDate !== undefined && { dueDate: data.dueDate }),
      ...(data.durationMinutes !== undefined && {
        durationMinutes: data.durationMinutes,
      }),
      ...(data.maximumScore !== undefined && {
        maximumScore: data.maximumScore,
      }),
      ...(data.isPublished !== undefined && {
        isPublished: data.isPublished,
      }),
    };
  }

  private questionCreateData(
    question: ExaminationTaskQuestionInput,
    sortOrder: number,
  ): Prisma.ExaminationTaskQuestionsCreateWithoutExaminationTaskInput {
    return {
      questionType: question.questionType,
      prompt: question.prompt,
      ...(question.description !== undefined && {
        description: question.description,
      }),
      isRequired: question.isRequired ?? false,
      allowOther: question.allowOther ?? false,
      points: question.points ?? 0,
      sortOrder,
      ...(question.options !== undefined && {
        options: {
          create: question.options.map((option, optionSortOrder) => ({
            label: option.label,
            isCorrect: option.isCorrect ?? false,
            sortOrder: optionSortOrder,
          })),
        },
      }),
    };
  }
}
