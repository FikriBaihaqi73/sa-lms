import type { Prisma } from "#generated/client";

export const profileChangeRequestSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  institutionId: true,
  userId: true,
  profileId: true,
  studentId: true,
  fieldName: true,
  oldValue: true,
  newValue: true,
  status: true,
  reason: true,
  rejectionReason: true,
  reviewedBy: true,
  reviewedAt: true,
  user: {
    select: {
      id: true,
      email: true,
    },
  },
  reviewer: {
    select: {
      id: true,
      email: true,
      profile: {
        select: {
          fullName: true,
        },
      },
    },
  },
  profile: {
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  },
  student: {
    select: {
      id: true,
      studentNumber: true,
      departmentId: true,
    },
  },
} satisfies Prisma.ProfileChangeRequestsSelect;

export type ProfileChangeRequestSelectType = typeof profileChangeRequestSelect;
