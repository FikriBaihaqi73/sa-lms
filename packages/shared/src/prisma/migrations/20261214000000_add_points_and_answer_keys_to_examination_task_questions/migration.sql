-- AlterTable
ALTER TABLE "examination_task_questions"
ADD COLUMN "points" DECIMAL(6, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "examination_task_question_options"
ADD COLUMN "is_correct" BOOLEAN NOT NULL DEFAULT false;
