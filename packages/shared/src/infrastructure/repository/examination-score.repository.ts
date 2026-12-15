import type { Prisma, PrismaClient } from "#generated/client";
import {
  type ExaminationScoreEntity,
  examinationScoreSelect,
} from "#selects/examination-score.select";

export interface CreateExaminationScoreInput {
  examinationId: string;
  studentId: string;
  score?: number;
  notes?: string;
  gradedBy?: string;
  gradedAt?: Date;
}

export interface UpdateExaminationScoreInput {
  score?: number;
  notes?: string;
  gradedBy?: string;
  gradedAt?: Date;
}

export interface ExaminationScoreSummaryFilters {
  institutionId: string;
  page: number;
  limit: number;
  search?: string;
  academicYearId?: string;
  classId?: string;
  subjectId?: string;
  status: "all" | "complete" | "incomplete" | "empty";
}

export interface ExaminationScoreParticipantFilters {
  institutionId: string;
  page: number;
  limit: number;
  search?: string;
  status: "all" | "graded" | "ungraded";
}

export class ExaminationScoreRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    data: CreateExaminationScoreInput,
  ): Promise<ExaminationScoreEntity> {
    return this.prisma.examinationScores.create({
      data: {
        examinationId: data.examinationId,
        studentId: data.studentId,

        ...(data.score !== undefined && {
          score: data.score,
        }),

        ...(data.notes !== undefined && {
          notes: data.notes,
        }),

        ...(data.gradedBy !== undefined && {
          gradedBy: data.gradedBy,
        }),

        ...(data.gradedAt !== undefined && {
          gradedAt: data.gradedAt,
        }),
      },
      select: examinationScoreSelect,
    });
  }

  async findById(id: string): Promise<ExaminationScoreEntity | null> {
    return this.prisma.examinationScores.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: examinationScoreSelect,
    });
  }

  async findByIdScoped(
    id: string,
    institutionId: string,
  ): Promise<ExaminationScoreEntity | null> {
    return this.prisma.examinationScores.findFirst({
      where: {
        id,
        deletedAt: null,
        examination: {
          classSubject: { class: { institution_id: institutionId } },
        },
      },
      select: examinationScoreSelect,
    });
  }

  async findByExaminationAndStudent(
    examinationId: string,
    studentId: string,
  ): Promise<ExaminationScoreEntity | null> {
    return this.prisma.examinationScores.findFirst({
      where: {
        examinationId,
        studentId,
        deletedAt: null,
      },
      select: examinationScoreSelect,
    });
  }

  async findByExamination(
    examinationId: string,
  ): Promise<ExaminationScoreEntity[]> {
    return this.prisma.examinationScores.findMany({
      where: {
        examinationId,
        deletedAt: null,
      },
      select: examinationScoreSelect,
    });
  }

  async findByExaminationScoped(
    examinationId: string,
    institutionId: string,
  ): Promise<ExaminationScoreEntity[]> {
    return this.prisma.examinationScores.findMany({
      where: {
        examinationId,
        deletedAt: null,
        examination: {
          classSubject: { class: { institution_id: institutionId } },
        },
      },
      select: examinationScoreSelect,
    });
  }

  async findByStudent(studentId: string): Promise<ExaminationScoreEntity[]> {
    return this.prisma.examinationScores.findMany({
      where: {
        studentId,
        deletedAt: null,
      },
      select: examinationScoreSelect,
    });
  }

  async findByStudentScoped(
    studentId: string,
    institutionId: string,
  ): Promise<ExaminationScoreEntity[]> {
    return this.prisma.examinationScores.findMany({
      where: {
        studentId,
        deletedAt: null,
        examination: {
          classSubject: { class: { institution_id: institutionId } },
        },
      },
      select: examinationScoreSelect,
    });
  }

  async findAll(institutionId?: string): Promise<ExaminationScoreEntity[]> {
    return this.prisma.examinationScores.findMany({
      where: {
        deletedAt: null,
        ...(institutionId
          ? {
              examination: {
                classSubject: {
                  class: {
                    institution_id: institutionId,
                  },
                },
              },
            }
          : {}),
      },
      select: examinationScoreSelect,
      orderBy: [{ updatedAt: "desc" }],
    });
  }

  async update(
    id: string,
    data: UpdateExaminationScoreInput,
  ): Promise<ExaminationScoreEntity> {
    return this.prisma.examinationScores.update({
      where: {
        id,
      },
      data: {
        ...(data.score !== undefined && {
          score: data.score,
        }),

        ...(data.notes !== undefined && {
          notes: data.notes,
        }),

        ...(data.gradedBy !== undefined && {
          gradedBy: data.gradedBy,
        }),

        ...(data.gradedAt !== undefined && {
          gradedAt: data.gradedAt,
        }),
      },
      select: examinationScoreSelect,
    });
  }

  async delete(id: string): Promise<ExaminationScoreEntity> {
    return this.prisma.examinationScores.update({
      where: {
        id,
      },
      data: {
        deletedAt: new Date(),
      },
      select: examinationScoreSelect,
    });
  }

  async findExaminationSummaries(filters: ExaminationScoreSummaryFilters) {
    const where: Prisma.ExaminationsWhereInput = {
      deletedAt: null,
      classSubject: {
        class: {
          institution_id: filters.institutionId,
          ...(filters.classId ? { id: filters.classId } : {}),
          ...(filters.academicYearId
            ? { academic_year_id: filters.academicYearId }
            : {}),
        },
        ...(filters.subjectId ? { subject_id: filters.subjectId } : {}),
      },
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: "insensitive" } },
              {
                classSubject: {
                  subject: {
                    name: { contains: filters.search, mode: "insensitive" },
                  },
                },
              },
              {
                classSubject: {
                  class: {
                    name: { contains: filters.search, mode: "insensitive" },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const examinations = await this.prisma.examinations.findMany({
      where,
      select: {
        id: true,
        title: true,
        examinationDate: true,
        classSubject: {
          select: {
            class: { select: { id: true, name: true } },
            subject: { select: { id: true, name: true } },
            academic_year: { select: { id: true, academic_year: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    const examIds = examinations.map((item) => item.id);
    const classIds = examinations
      .map((item) => item.classSubject?.class.id)
      .filter((id): id is string => Boolean(id));
    const [roster, scores] = await Promise.all([
      this.prisma.classStudent.findMany({
        where: { classId: { in: classIds }, deletedAt: null },
        select: { classId: true, studentId: true },
      }),
      this.prisma.examinationScores.findMany({
        where: { examinationId: { in: examIds }, deletedAt: null },
        select: { examinationId: true, studentId: true, score: true },
      }),
    ]);
    const rosterByClass = new Map<string, Set<string>>();
    for (const item of roster)
      rosterByClass.set(
        item.classId,
        new Set([...(rosterByClass.get(item.classId) ?? []), item.studentId]),
      );
    const scoresByExam = new Map<string, typeof scores>();
    for (const item of scores)
      scoresByExam.set(item.examinationId, [
        ...(scoresByExam.get(item.examinationId) ?? []),
        item,
      ]);
    const summaries = examinations
      .map((exam) => {
        const examScores = scoresByExam.get(exam.id) ?? [];
        const students = new Set(
          rosterByClass.get(exam.classSubject?.class.id ?? "") ?? [],
        );
        for (const score of examScores) students.add(score.studentId);
        const graded = examScores.filter((score) => score.score !== null);
        const averageScore = graded.length
          ? graded.reduce((sum, score) => sum + Number(score.score), 0) /
            graded.length
          : null;
        const participantCount = students.size;
        const progressPercent = participantCount
          ? Math.round((graded.length / participantCount) * 100)
          : 0;
        const progress =
          graded.length === 0
            ? "empty"
            : graded.length === participantCount
              ? "complete"
              : "incomplete";
        return {
          ...exam,
          participantCount,
          gradedCount: graded.length,
          ungradedCount: Math.max(participantCount - graded.length, 0),
          averageScore,
          progressPercent,
          progress,
        };
      })
      .filter(
        (item) => filters.status === "all" || item.progress === filters.status,
      );
    const start = (filters.page - 1) * filters.limit;
    return {
      data: summaries.slice(start, start + filters.limit),
      totalData: summaries.length,
      totalPages: Math.ceil(summaries.length / filters.limit),
      currentPage: filters.page,
      perPage: filters.limit,
    };
  }

  async findExaminationParticipants(
    examinationId: string,
    filters: ExaminationScoreParticipantFilters,
  ) {
    const examination = await this.prisma.examinations.findFirst({
      where: {
        id: examinationId,
        deletedAt: null,
        classSubject: { class: { institution_id: filters.institutionId } },
      },
      select: {
        id: true,
        title: true,
        examinationDate: true,
        maximumScore: true,
        classSubject: {
          select: {
            class: { select: { id: true, name: true } },
            subject: { select: { id: true, name: true } },
            academic_year: { select: { id: true, academic_year: true } },
          },
        },
      },
    });
    if (!examination) return null;
    const classId = examination.classSubject?.class.id;
    const roster = classId
      ? await this.prisma.classStudent.findMany({
          where: { classId, deletedAt: null },
          select: {
            studentId: true,
            classes: { select: { name: true } },
            student: {
              select: {
                id: true,
                studentNumber: true,
                profile: { select: { fullName: true, email: true } },
              },
            },
          },
        })
      : [];
    const scores = await this.prisma.examinationScores.findMany({
      where: { examinationId, deletedAt: null },
      select: {
        id: true,
        studentId: true,
        score: true,
        notes: true,
        gradedAt: true,
        gradedBy: true,
        grader: { select: { email: true } },
        student: {
          select: {
            id: true,
            studentNumber: true,
            profile: { select: { fullName: true, email: true } },
          },
        },
      },
    });
    type Participant = {
      studentId: string;
      studentNumber: string;
      fullName: string;
      email: string | null;
      className: string;
      isClassMember: boolean;
      score: {
        id: string;
        score: number | null;
        notes: string | null;
        gradedBy: { email: string } | null;
        gradedAt: Date | null;
      } | null;
    };
    const participants = new Map<string, Participant>();
    for (const item of roster)
      participants.set(item.studentId, {
        studentId: item.studentId,
        studentNumber: item.student.studentNumber,
        fullName: item.student.profile?.fullName ?? "Siswa",
        email: item.student.profile?.email ?? null,
        className: item.classes.name,
        isClassMember: true,
        score: null,
      });
    for (const item of scores) {
      const current = participants.get(item.studentId);
      participants.set(item.studentId, {
        studentId: item.studentId,
        studentNumber: current?.studentNumber ?? item.student.studentNumber,
        fullName:
          current?.fullName ?? item.student.profile?.fullName ?? "Siswa",
        email: current?.email ?? item.student.profile?.email ?? null,
        className:
          current?.className ?? examination.classSubject?.class.name ?? "Kelas",
        isClassMember: Boolean(current),
        score: {
          id: item.id,
          score: item.score === null ? null : Number(item.score),
          notes: item.notes,
          gradedBy: item.grader,
          gradedAt: item.gradedAt,
        },
      });
    }
    const all = Array.from(participants.values()).sort((a, b) =>
      a.fullName.localeCompare(b.fullName),
    );
    const graded = all.filter(
      (item) => item.score?.score !== null && item.score?.score !== undefined,
    );
    const values = graded.map((item) => item.score?.score ?? 0);
    const search = filters.search?.toLowerCase();
    const filtered = all.filter(
      (item) =>
        (!search ||
          item.fullName.toLowerCase().includes(search) ||
          item.studentNumber.toLowerCase().toLowerCase().includes(search)) &&
        (filters.status === "all" ||
          (filters.status === "graded"
            ? item.score?.score !== null && item.score?.score !== undefined
            : item.score?.score === null || item.score === null)),
    );
    const start = (filters.page - 1) * filters.limit;
    return {
      data: {
        examination: {
          ...examination,
          maximumScore:
            examination.maximumScore === null
              ? null
              : Number(examination.maximumScore),
        },
        stats: {
          participantCount: all.length,
          gradedCount: graded.length,
          ungradedCount: all.length - graded.length,
          averageScore: values.length
            ? values.reduce((sum, value) => sum + value, 0) / values.length
            : null,
          minScore: values.length ? Math.min(...values) : null,
          maxScore: values.length ? Math.max(...values) : null,
        },
        participants: filtered.slice(start, start + filters.limit),
      },
      totalData: filtered.length,
      totalPages: Math.ceil(filtered.length / filters.limit),
      currentPage: filters.page,
      perPage: filters.limit,
    };
  }
}
