-- DropForeignKey
ALTER TABLE "Attendances" DROP CONSTRAINT "Attendances_schedule_id_fkey";

-- AddForeignKey
ALTER TABLE "Attendances" ADD CONSTRAINT "Attendances_schedule_id_fkey" FOREIGN KEY ("schedule_id") REFERENCES "schedules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "Attendances_attendance_schedule_id_student_id_attendance_date_k" RENAME TO "Attendances_attendance_schedule_id_student_id_attendance_da_key";
