import { createZodDto } from "nestjs-zod/dto";
import { z } from "zod";

export const PROFILE_CHANGE_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;

export type ProfileChangeStatus = (typeof PROFILE_CHANGE_STATUSES)[number];

export type StudentProfileFieldName =
  | "fullName"
  | "identityNumber"
  | "gender"
  | "birthPlace"
  | "birthDate"
  | "address"
  | "phoneNumber"
  | "email"
  | "photoUrl"
  | "studentNumber"
  | "departmentId"
  | "classId"
  | "roleId"
  | "institutionId";

export interface FieldPermissionRule {
  fieldName: StudentProfileFieldName;
  label: string;
  category: "personal" | "academic" | "system";
  editable: boolean;
  requiresApproval: boolean;
  maxEditsPerWindow: number;
  windowDays: number;
  validationDescription: string;
}

export const STUDENT_PROFILE_FIELD_RULES: Record<
  StudentProfileFieldName,
  FieldPermissionRule
> = {
  phoneNumber: {
    fieldName: "phoneNumber",
    label: "Nomor Telepon",
    category: "personal",
    editable: true,
    requiresApproval: false,
    maxEditsPerWindow: 5,
    windowDays: 30,
    validationDescription: "10–20 karakter angka atau tanda + / -.",
  },
  address: {
    fieldName: "address",
    label: "Alamat",
    category: "personal",
    editable: true,
    requiresApproval: false,
    maxEditsPerWindow: 5,
    windowDays: 30,
    validationDescription: "Maksimal 500 karakter.",
  },
  photoUrl: {
    fieldName: "photoUrl",
    label: "URL Foto Profil",
    category: "personal",
    editable: true,
    requiresApproval: false,
    maxEditsPerWindow: 10,
    windowDays: 30,
    validationDescription: "Harus berupa URL http/https yang valid.",
  },
  email: {
    fieldName: "email",
    label: "Email Kontak",
    category: "personal",
    editable: true,
    requiresApproval: false,
    maxEditsPerWindow: 3,
    windowDays: 30,
    validationDescription: "Harus berupa format email yang valid.",
  },
  birthPlace: {
    fieldName: "birthPlace",
    label: "Tempat Lahir",
    category: "personal",
    editable: true,
    requiresApproval: false,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription: "Minimal 2 karakter, maksimal 120 karakter.",
  },
  fullName: {
    fieldName: "fullName",
    label: "Nama Lengkap",
    category: "personal",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 3,
    windowDays: 30,
    validationDescription:
      "Minimal 2 karakter, maksimal 255 karakter (perlu persetujuan admin).",
  },
  identityNumber: {
    fieldName: "identityNumber",
    label: "Nomor Identitas (NIK)",
    category: "personal",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription:
      "8–30 karakter alfanumerik (perlu persetujuan admin).",
  },
  gender: {
    fieldName: "gender",
    label: "Jenis Kelamin",
    category: "personal",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription:
      "Pilih Laki-laki atau Perempuan (perlu persetujuan admin).",
  },
  birthDate: {
    fieldName: "birthDate",
    label: "Tanggal Lahir",
    category: "personal",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription:
      "Format tanggal YYYY-MM-DD yang valid (perlu persetujuan admin).",
  },
  studentNumber: {
    fieldName: "studentNumber",
    label: "NIS / NISN",
    category: "academic",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription:
      "3–30 karakter, wajib unik (perlu persetujuan admin).",
  },
  departmentId: {
    fieldName: "departmentId",
    label: "Jurusan",
    category: "academic",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription:
      "Pilih jurusan terdaftar di institusi (perlu persetujuan admin).",
  },
  classId: {
    fieldName: "classId",
    label: "Kelas",
    category: "academic",
    editable: true,
    requiresApproval: true,
    maxEditsPerWindow: 2,
    windowDays: 30,
    validationDescription:
      "Pilih kelas terdaftar di institusi (perlu persetujuan admin).",
  },
  roleId: {
    fieldName: "roleId",
    label: "Peran Sistem",
    category: "system",
    editable: false,
    requiresApproval: false,
    maxEditsPerWindow: 0,
    windowDays: 30,
    validationDescription: "Tidak dapat diubah oleh siswa.",
  },
  institutionId: {
    fieldName: "institutionId",
    label: "Institusi",
    category: "system",
    editable: false,
    requiresApproval: false,
    maxEditsPerWindow: 0,
    windowDays: 30,
    validationDescription: "Tidak dapat diubah oleh siswa.",
  },
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateProfileFieldValue(
  fieldName: StudentProfileFieldName,
  rawValue: string,
): { valid: boolean; normalized: string; error?: string } {
  const value = rawValue.trim();
  if (!value) {
    return {
      valid: false,
      normalized: value,
      error: "Nilai baru wajib diisi.",
    };
  }

  switch (fieldName) {
    case "fullName":
      if (value.length < 2 || value.length > 255) {
        return {
          valid: false,
          normalized: value,
          error: "Nama lengkap harus 2–255 karakter.",
        };
      }
      return { valid: true, normalized: value };

    case "phoneNumber":
      if (!/^[0-9+\-\s()]{8,20}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          error: "Format nomor telepon tidak valid (8–20 karakter).",
        };
      }
      return { valid: true, normalized: value };

    case "email":
      if (!z.string().email().safeParse(value).success) {
        return {
          valid: false,
          normalized: value,
          error: "Format email tidak valid.",
        };
      }
      return { valid: true, normalized: value };

    case "address":
      if (value.length > 500) {
        return {
          valid: false,
          normalized: value,
          error: "Alamat maksimal 500 karakter.",
        };
      }
      return { valid: true, normalized: value };

    case "birthPlace":
      if (value.length < 2 || value.length > 120) {
        return {
          valid: false,
          normalized: value,
          error: "Tempat lahir harus 2–120 karakter.",
        };
      }
      return { valid: true, normalized: value };

    case "birthDate": {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          error: "Tanggal lahir harus berformat YYYY-MM-DD.",
        };
      }
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) {
        return {
          valid: false,
          normalized: value,
          error: "Tanggal lahir tidak valid.",
        };
      }
      return { valid: true, normalized: value };
    }

    case "gender": {
      const allowed = ["Laki-laki", "Perempuan", "male", "female", "L", "P"];
      if (!allowed.includes(value)) {
        return {
          valid: false,
          normalized: value,
          error: "Jenis kelamin harus Laki-laki atau Perempuan.",
        };
      }
      return { valid: true, normalized: value };
    }

    case "identityNumber":
      if (!/^[a-zA-Z0-9-]{8,30}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          error: "Nomor identitas harus 8–30 karakter alfanumerik.",
        };
      }
      return { valid: true, normalized: value };

    case "studentNumber":
      if (value.length < 3 || value.length > 30) {
        return {
          valid: false,
          normalized: value,
          error: "NIS / NISN harus 3–30 karakter.",
        };
      }
      return { valid: true, normalized: value };

    case "departmentId":
    case "classId":
      if (!uuidRegex.test(value)) {
        return {
          valid: false,
          normalized: value,
          error: "Pilihan ID tidak valid.",
        };
      }
      return { valid: true, normalized: value };

    case "photoUrl":
      if (!z.string().url().safeParse(value).success) {
        return {
          valid: false,
          normalized: value,
          error: "URL foto tidak valid.",
        };
      }
      return { valid: true, normalized: value };

    default:
      return {
        valid: false,
        normalized: value,
        error: "Field ini tidak dapat diubah.",
      };
  }
}

export const StudentProfileFieldEnum = z.enum([
  "fullName",
  "identityNumber",
  "gender",
  "birthPlace",
  "birthDate",
  "address",
  "phoneNumber",
  "email",
  "photoUrl",
  "studentNumber",
  "departmentId",
  "classId",
  "roleId",
  "institutionId",
]);

export const CreateProfileChangeRequestSchema = z.object({
  fieldName: StudentProfileFieldEnum.describe(
    "Nama field profil yang diajukan",
  ),
  newValue: z
    .string()
    .trim()
    .min(1, "Nilai baru wajib diisi.")
    .max(500, "Nilai baru maksimal 500 karakter.")
    .describe("Nilai baru yang diajukan"),
  reason: z
    .string()
    .trim()
    .min(3, "Alasan perubahan minimal 3 karakter.")
    .max(500, "Alasan perubahan maksimal 500 karakter.")
    .describe("Alasan pengajuan perubahan data"),
});

export const ApproveProfileChangeRequestSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Catatan persetujuan maksimal 500 karakter.")
    .optional()
    .describe("Catatan opsional dari admin saat menyetujui"),
});

export const RejectProfileChangeRequestSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(5, "Alasan penolakan wajib diisi minimal 5 karakter.")
    .max(500, "Alasan penolakan maksimal 500 karakter.")
    .describe("Alasan wajib saat admin menolak pengajuan"),
});

export const ProfileChangeRequestQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).describe("Nomor halaman"),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10)
    .describe("Jumlah data per halaman"),
  status: z
    .enum(["pending", "approved", "rejected"])
    .optional()
    .describe("Filter berdasarkan status pengajuan"),
  fieldName: StudentProfileFieldEnum.optional().describe(
    "Filter berdasarkan nama field",
  ),
  search: z
    .string()
    .optional()
    .describe("Pencarian nama siswa, NIS, email, atau nilai"),
});

export class CreateProfileChangeRequestDto extends createZodDto(
  CreateProfileChangeRequestSchema,
) {}
export class ApproveProfileChangeRequestDto extends createZodDto(
  ApproveProfileChangeRequestSchema,
) {}
export class RejectProfileChangeRequestDto extends createZodDto(
  RejectProfileChangeRequestSchema,
) {}
export class ProfileChangeRequestQueryDto extends createZodDto(
  ProfileChangeRequestQuerySchema,
) {}
