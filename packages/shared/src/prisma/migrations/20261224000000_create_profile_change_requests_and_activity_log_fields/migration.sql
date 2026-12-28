-- AlterTable: add old_data, new_data, and details columns to ActivityLogs
ALTER TABLE "ActivityLogs" ADD COLUMN IF NOT EXISTS "old_data" JSONB;
ALTER TABLE "ActivityLogs" ADD COLUMN IF NOT EXISTS "new_data" JSONB;
ALTER TABLE "ActivityLogs" ADD COLUMN IF NOT EXISTS "details" TEXT;

-- CreateTable: profile_change_requests
CREATE TABLE IF NOT EXISTS "profile_change_requests" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "institution_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "profile_id" UUID NOT NULL,
    "student_id" UUID,
    "field_name" VARCHAR(100) NOT NULL,
    "old_value" TEXT,
    "new_value" TEXT,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "rejection_reason" TEXT,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMP,

    CONSTRAINT "profile_change_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "profile_change_requests_institution_id_status_idx" ON "profile_change_requests"("institution_id", "status");
CREATE INDEX IF NOT EXISTS "profile_change_requests_user_id_field_name_status_idx" ON "profile_change_requests"("user_id", "field_name", "status");
CREATE INDEX IF NOT EXISTS "profile_change_requests_profile_id_idx" ON "profile_change_requests"("profile_id");

DO $$ BEGIN
  ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
