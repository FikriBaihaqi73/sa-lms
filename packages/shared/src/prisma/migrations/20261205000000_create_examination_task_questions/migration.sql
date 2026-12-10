-- CreateEnum
CREATE TYPE "ExaminationTaskQuestionType" AS ENUM ('multiple_choice', 'checkbox', 'short_answer', 'paragraph');

-- CreateTable
CREATE TABLE "examination_task_questions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "examination_task_id" UUID NOT NULL,
    "question_type" "ExaminationTaskQuestionType" NOT NULL,
    "prompt" TEXT NOT NULL,
    "description" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "allow_other" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "examination_task_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_task_question_options" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "question_id" UUID NOT NULL,
    "label" VARCHAR(500) NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "examination_task_question_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "examination_task_questions_examination_task_id_idx" ON "examination_task_questions"("examination_task_id");

-- CreateIndex
CREATE INDEX "examination_task_question_options_question_id_idx" ON "examination_task_question_options"("question_id");

-- AddForeignKey
ALTER TABLE "examination_task_questions" ADD CONSTRAINT "examination_task_questions_examination_task_id_fkey" FOREIGN KEY ("examination_task_id") REFERENCES "examination_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_task_question_options" ADD CONSTRAINT "examination_task_question_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "examination_task_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
