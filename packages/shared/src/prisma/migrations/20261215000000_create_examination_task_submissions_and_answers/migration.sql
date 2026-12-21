-- CreateEnum
CREATE TYPE "ExaminationTaskSubmissionStatus" AS ENUM ('in_progress', 'pending_manual_grading', 'graded');

-- CreateTable
CREATE TABLE "examination_task_submissions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "examination_task_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "status" "ExaminationTaskSubmissionStatus" NOT NULL DEFAULT 'pending_manual_grading',
    "auto_score" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "manual_score" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "total_score" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "max_score" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "percentage_score" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "submitted_at" TIMESTAMP,
    "graded_at" TIMESTAMP,
    "graded_by" UUID,
    "feedback" TEXT,

    CONSTRAINT "examination_task_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_task_answers" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "submission_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "selected_option_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "text_answer" TEXT,
    "is_correct" BOOLEAN,
    "earned_points" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "requires_manual_grading" BOOLEAN NOT NULL DEFAULT false,
    "is_manually_graded" BOOLEAN NOT NULL DEFAULT false,
    "grader_notes" TEXT,

    CONSTRAINT "examination_task_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "examination_task_submissions_examination_task_id_idx" ON "examination_task_submissions"("examination_task_id");

-- CreateIndex
CREATE INDEX "examination_task_submissions_student_id_idx" ON "examination_task_submissions"("student_id");

-- CreateIndex
CREATE INDEX "examination_task_submissions_status_idx" ON "examination_task_submissions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "examination_task_submissions_examination_task_id_student_id_key" ON "examination_task_submissions"("examination_task_id", "student_id");

-- CreateIndex
CREATE INDEX "examination_task_answers_submission_id_idx" ON "examination_task_answers"("submission_id");

-- CreateIndex
CREATE INDEX "examination_task_answers_question_id_idx" ON "examination_task_answers"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_task_answers_submission_id_question_id_key" ON "examination_task_answers"("submission_id", "question_id");

-- AddForeignKey
ALTER TABLE "examination_task_submissions" ADD CONSTRAINT "examination_task_submissions_examination_task_id_fkey" FOREIGN KEY ("examination_task_id") REFERENCES "examination_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_task_submissions" ADD CONSTRAINT "examination_task_submissions_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_task_submissions" ADD CONSTRAINT "examination_task_submissions_graded_by_fkey" FOREIGN KEY ("graded_by") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_task_answers" ADD CONSTRAINT "examination_task_answers_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "examination_task_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_task_answers" ADD CONSTRAINT "examination_task_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "examination_task_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
