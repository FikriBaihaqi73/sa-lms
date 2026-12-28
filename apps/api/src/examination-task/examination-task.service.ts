import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import type { ExaminationTask } from "@repo/shared/entities/examination-task.entity";
import type { ExaminationTaskSubmissionDetail } from "@repo/shared/entities/examination-task-submission.entity";
import {
  type ExaminationTaskPaginationResult,
  ExaminationTaskRepository,
  type ExaminationTaskSearchInput,
} from "@repo/shared/infrastructure/repository/examination-task.repository";
import {
  type ExaminationTaskSubmissionPaginationResult,
  ExaminationTaskSubmissionRepository,
  type ExaminationTaskSubmissionSearchInput,
} from "@repo/shared/infrastructure/repository/examination-task-submission.repository";
import type {
  AutoGradeExaminationTaskDto,
  CreateExaminationTaskDto,
  UpdateExaminationTaskDto,
} from "@repo/shared/schemas/examination-task.schema";
import type {
  GradeExaminationTaskSubmissionDto,
  SubmitExaminationTaskDto,
} from "@repo/shared/schemas/examination-task-submission.schema";
import {
  type ExaminationTaskAutoGradeResult,
  gradeExaminationTask,
} from "@repo/shared/services/examination-task-grader";
import { PrismaService } from "../prisma/prisma.service";

interface AuthenticatedUser {
  sub: string;
}

@Injectable()
export class ExaminationTaskService {
  private readonly submissions: ExaminationTaskSubmissionRepository;

  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: ExaminationTaskRepository,
    @Optional() submissionRepository?: ExaminationTaskSubmissionRepository,
  ) {
    this.submissions =
      submissionRepository ??
      new ExaminationTaskSubmissionRepository(this.prisma.client);
  }

  async findAll(
    examinationId: string,
    query: ExaminationTaskSearchInput,
    user: AuthenticatedUser,
  ): Promise<ExaminationTaskPaginationResult> {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.requireExamination(examinationId, institutionId);
    if (query.examinationTypeId)
      await this.requireExaminationType(query.examinationTypeId, institutionId);
    return this.repository.findAllByExamination(
      examinationId,
      institutionId,
      query,
    );
  }

  async findById(
    examinationId: string,
    taskId: string,
    user: AuthenticatedUser,
  ): Promise<ExaminationTask> {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.requireExamination(examinationId, institutionId);
    const task = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!task) throw new NotFoundException("Tugas ujian tidak ditemukan.");
    return task;
  }

  async create(
    examinationId: string,
    data: CreateExaminationTaskDto,
    user: AuthenticatedUser,
  ): Promise<ExaminationTask> {
    const institutionId = await this.institutionIdFor(user.sub);
    await this.requireExamination(examinationId, institutionId);
    if (data.examinationTypeId) {
      await this.requireExaminationType(data.examinationTypeId, institutionId);
    }
    if (data.fileId) {
      await this.requireFile(data.fileId);
    }
    return this.repository.create({
      createdBy: user.sub,
      examinationId,
      ...(data.examinationTypeId !== undefined && {
        examinationTypeId: data.examinationTypeId,
      }),
      title: data.title,
      ...(data.instructions !== undefined && {
        instructions: data.instructions,
      }),
      ...(data.fileId !== undefined && { fileId: data.fileId }),
      ...(data.scheduledAt !== undefined && {
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      }),
      ...(data.dueDate !== undefined && {
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      }),
      ...(data.durationMinutes !== undefined && {
        durationMinutes: data.durationMinutes,
      }),
      ...(data.maximumScore !== undefined && {
        maximumScore: data.maximumScore,
      }),
      isPublished: data.isPublished ?? false,
      ...(data.questions !== undefined && { questions: data.questions }),
    });
  }

  async update(
    examinationId: string,
    taskId: string,
    data: UpdateExaminationTaskDto,
    user: AuthenticatedUser,
  ): Promise<ExaminationTask> {
    const institutionId = await this.institutionIdFor(user.sub);
    const current = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!current) throw new NotFoundException("Tugas ujian tidak ditemukan.");
    if (data.examinationTypeId) {
      await this.requireExaminationType(data.examinationTypeId, institutionId);
    }
    if (data.fileId) {
      await this.requireFile(data.fileId);
    }
    return this.repository.update(taskId, institutionId, {
      updatedBy: user.sub,
      ...(data.examinationTypeId !== undefined && {
        examinationTypeId: data.examinationTypeId,
      }),
      ...(data.title !== undefined && { title: data.title }),
      ...(data.instructions !== undefined && {
        instructions: data.instructions,
      }),
      ...(data.fileId !== undefined && { fileId: data.fileId }),
      ...(data.scheduledAt !== undefined && {
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      }),
      ...(data.dueDate !== undefined && {
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      }),
      ...(data.durationMinutes !== undefined && {
        durationMinutes: data.durationMinutes,
      }),
      ...(data.maximumScore !== undefined && {
        maximumScore: data.maximumScore,
      }),
      ...(data.isPublished !== undefined && {
        isPublished: data.isPublished,
      }),
      ...(data.questions !== undefined && { questions: data.questions }),
    });
  }

  async togglePublish(
    examinationId: string,
    taskId: string,
    isPublished: boolean,
    user: AuthenticatedUser,
  ): Promise<ExaminationTask> {
    const institutionId = await this.institutionIdFor(user.sub);
    const current = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!current) throw new NotFoundException("Tugas ujian tidak ditemukan.");
    return this.repository.togglePublish(
      taskId,
      institutionId,
      isPublished,
      user.sub,
    );
  }

  async softDelete(
    examinationId: string,
    taskId: string,
    user: AuthenticatedUser,
  ): Promise<ExaminationTask> {
    const institutionId = await this.institutionIdFor(user.sub);
    const current = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!current) throw new NotFoundException("Tugas ujian tidak ditemukan.");
    return this.repository.softDelete(taskId, institutionId, user.sub);
  }

  async autoGrade(
    examinationId: string,
    taskId: string,
    data: AutoGradeExaminationTaskDto,
    user: AuthenticatedUser,
  ): Promise<
    ExaminationTaskAutoGradeResult & { taskId: string; examinationId: string }
  > {
    const institutionId = await this.institutionIdFor(user.sub);
    const task = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!task) throw new NotFoundException("Tugas ujian tidak ditemukan.");

    const result = gradeExaminationTask(task.questions, data.answers);

    if (data.studentId) {
      const student = await this.prisma.client.student.findFirst({
        where: { id: data.studentId, deletedAt: null },
        select: { id: true },
      });
      if (!student) {
        throw new NotFoundException("Siswa tidak ditemukan.");
      }
      await this.prisma.client.examinationScores.upsert({
        where: {
          examinationId_studentId: {
            examinationId,
            studentId: data.studentId,
          },
        },
        update: {
          score: result.earnedPoints,
          gradedBy: user.sub,
          gradedAt: new Date(),
          notes: "Penilaian otomatis berdasarkan kunci jawaban",
        },
        create: {
          examinationId,
          studentId: data.studentId,
          score: result.earnedPoints,
          gradedBy: user.sub,
          gradedAt: new Date(),
          notes: "Penilaian otomatis berdasarkan kunci jawaban",
        },
      });
    }

    return {
      taskId: task.id,
      examinationId,
      ...result,
    };
  }

  async findSubmissions(
    examinationId: string,
    taskId: string,
    query: ExaminationTaskSubmissionSearchInput,
    user: AuthenticatedUser,
  ): Promise<ExaminationTaskSubmissionPaginationResult> {
    const institutionId = await this.institutionIdFor(user.sub);
    const task = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!task) throw new NotFoundException("Tugas ujian tidak ditemukan.");
    return this.submissions.findAllByTask(taskId, institutionId, query);
  }

  async findSubmissionById(
    examinationId: string,
    taskId: string,
    submissionId: string,
    user: AuthenticatedUser,
  ): Promise<ExaminationTaskSubmissionDetail> {
    const institutionId = await this.institutionIdFor(user.sub);
    const task = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!task) throw new NotFoundException("Tugas ujian tidak ditemukan.");
    const submission = await this.submissions.findById(
      submissionId,
      institutionId,
      taskId,
    );
    if (!submission) {
      throw new NotFoundException("Pengumpulan tugas ujian tidak ditemukan.");
    }
    return submission;
  }

  async submitTask(
    examinationId: string,
    taskId: string,
    data: SubmitExaminationTaskDto,
    user: AuthenticatedUser,
  ): Promise<{
    submission: ExaminationTaskSubmissionDetail;
    syncedToStudentGrades: boolean;
  }> {
    const institutionId = await this.institutionIdFor(user.sub);
    const task = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!task) throw new NotFoundException("Tugas ujian tidak ditemukan.");

    const student = await this.prisma.client.student.findFirst({
      where: {
        id: data.studentId,
        deletedAt: null,
        profile: { institutionId },
      },
      select: { id: true },
    });
    if (!student) throw new NotFoundException("Siswa tidak ditemukan.");

    const submission = await this.submissions.submitAndAutoGrade({
      examinationTaskId: taskId,
      studentId: data.studentId,
      questions: task.questions,
      answers: data.answers,
    });

    let syncedToStudentGrades = false;
    if (submission.status === "graded") {
      const syncResult =
        await this.submissions.syncToExaminationAndStudentGrades(
          examinationId,
          data.studentId,
          institutionId,
          user.sub,
        );
      syncedToStudentGrades = syncResult.studentGradeSynced;
    }

    return { submission, syncedToStudentGrades };
  }

  async gradeSubmission(
    examinationId: string,
    taskId: string,
    submissionId: string,
    data: GradeExaminationTaskSubmissionDto,
    user: AuthenticatedUser,
  ): Promise<{
    submission: ExaminationTaskSubmissionDetail;
    syncedToStudentGrades: boolean;
  }> {
    const institutionId = await this.institutionIdFor(user.sub);
    const task = await this.repository.findById(
      taskId,
      institutionId,
      examinationId,
    );
    if (!task) throw new NotFoundException("Tugas ujian tidak ditemukan.");

    const existing = await this.submissions.findById(
      submissionId,
      institutionId,
      taskId,
    );
    if (!existing) {
      throw new NotFoundException("Pengumpulan tugas ujian tidak ditemukan.");
    }

    let updated: ExaminationTaskSubmissionDetail;
    try {
      updated = await this.submissions.gradeManualAnswers({
        submissionId,
        gradedBy: user.sub,
        grades: data.grades,
        ...(data.feedback !== undefined && { feedback: data.feedback }),
      });
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : "Penilaian esai gagal.",
      );
    }

    let syncedToStudentGrades = false;
    if (updated.status === "graded") {
      const syncResult =
        await this.submissions.syncToExaminationAndStudentGrades(
          examinationId,
          updated.studentId,
          institutionId,
          user.sub,
        );
      syncedToStudentGrades = syncResult.studentGradeSynced;
    }

    return { submission: updated, syncedToStudentGrades };
  }

  private async institutionIdFor(userId: string): Promise<string> {
    const profile = await this.prisma.client.profile.findFirst({
      where: { userId, deletedAt: null },
      select: { institutionId: true },
    });
    if (!profile?.institutionId) {
      throw new ForbiddenException("Akses ditolak.");
    }
    return profile.institutionId;
  }

  private async requireExamination(
    examinationId: string,
    institutionId: string,
  ): Promise<void> {
    const examination = await this.prisma.client.examinations.findFirst({
      where: {
        id: examinationId,
        deletedAt: null,
        classSubject: { class: { institution_id: institutionId } },
      },
      select: { id: true },
    });
    if (!examination) {
      throw new NotFoundException("Ujian tidak ditemukan.");
    }
  }

  private async requireFile(fileId: string): Promise<void> {
    const file = await this.prisma.client.files.findFirst({
      where: { id: fileId, deletedAt: null },
      select: { id: true },
    });
    if (!file) {
      throw new NotFoundException("Berkas lampiran tidak ditemukan.");
    }
  }

  private async requireExaminationType(
    examinationTypeId: string,
    institutionId: string,
  ): Promise<void> {
    const examinationType = await this.prisma.client.examinationTypes.findFirst(
      {
        where: {
          id: examinationTypeId,
          institution_id: institutionId,
          deleted_at: null,
        },
        select: { id: true },
      },
    );
    if (!examinationType) {
      throw new NotFoundException("Jenis ujian tidak ditemukan.");
    }
  }
}
