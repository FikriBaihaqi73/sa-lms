-- CreateTable
CREATE TABLE "examination_tasks" (
    "id" UUID NOT NULL,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "examination_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "instructions" TEXT,
    "file_id" UUID,
    "due_date" TIMESTAMP,
    "maximum_score" DECIMAL(5,2),
    "is_published" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "examination_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "examination_tasks_examination_id_idx" ON "examination_tasks"("examination_id");

-- CreateIndex
CREATE INDEX "examination_tasks_file_id_idx" ON "examination_tasks"("file_id");

-- AddForeignKey
ALTER TABLE "examination_tasks" ADD CONSTRAINT "examination_tasks_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_tasks" ADD CONSTRAINT "examination_tasks_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "Files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_tasks" ADD CONSTRAINT "examination_tasks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_tasks" ADD CONSTRAINT "examination_tasks_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
