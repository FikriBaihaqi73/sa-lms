import type { Prisma } from "#generated/client";
import { profileChangeRequestSelect } from "../selects/profile-change-request.select";

export type ProfileChangeRequestEntity =
  Prisma.ProfileChangeRequestsGetPayload<{
    select: typeof profileChangeRequestSelect;
  }>;

export type ProfileChangeRequestListEntity = ProfileChangeRequestEntity[];
