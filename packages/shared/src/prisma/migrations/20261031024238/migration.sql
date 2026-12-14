-- CreateTable (idempotent guard because 20261031021545 already creates referral_codes)
CREATE TABLE IF NOT EXISTS "referral_codes" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP NOT NULL,
    "deleted_at" TIMESTAMP,
    "code" VARCHAR(100) NOT NULL,
    "institution_id" UUID NOT NULL,
    "usage_quota" INTEGER,
    "used_count" INTEGER NOT NULL DEFAULT 0,
    "enrollment_year" INTEGER,
    "department_id" UUID,
    "expires_at" TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "referral_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "referral_codes_code_key" ON "referral_codes"("code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "referral_codes_institution_id_idx" ON "referral_codes"("institution_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "referral_codes_code_idx" ON "referral_codes"("code");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'referral_codes_institution_id_fkey'
    ) THEN
        ALTER TABLE "referral_codes"
            ADD CONSTRAINT "referral_codes_institution_id_fkey"
            FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'referral_codes_department_id_fkey'
    ) THEN
        ALTER TABLE "referral_codes"
            ADD CONSTRAINT "referral_codes_department_id_fkey"
            FOREIGN KEY ("department_id") REFERENCES "Departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
