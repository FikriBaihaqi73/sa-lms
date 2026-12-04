-- AlterTable
ALTER TABLE "examination_tasks" ADD COLUMN "assignment_type_id" UUID;
ALTER TABLE "examination_tasks" ADD COLUMN "scheduled_at" TIMESTAMP;
ALTER TABLE "examination_tasks" ADD COLUMN "duration_minutes" INTEGER;

-- CreateIndex
CREATE INDEX "examination_tasks_assignment_type_id_idx" ON "examination_tasks"("assignment_type_id");

-- AddForeignKey
ALTER TABLE "examination_tasks" ADD CONSTRAINT "examination_tasks_assignment_type_id_fkey" FOREIGN KEY ("assignment_type_id") REFERENCES "AssignmentTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
