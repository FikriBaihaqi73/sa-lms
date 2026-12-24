export interface ProfileInstitution {
	id: string;
	name: string;
	code?: string | null;
}

export interface ProfileRole {
	id: string;
	name: string;
}

export interface ProfileReligion {
	id: string;
	name: string;
}

export interface ProfileNationality {
	id: string;
	name: string;
}

export interface Profile {
	id: string;
	userId: string;
	institutionId: string;
	roleId: string;
	fullName: string;
	identityNumber?: string | null;
	gender?: string | null;
	birthPlace?: string | null;
	birthDate?: string | null;
	religionId?: string | null;
	nationalityId?: string | null;
	address?: string | null;
	phoneNumber?: string | null;
	email?: string | null;
	photoUrl?: string | null;
	createdAt?: string;
	updatedAt?: string;
	institution?: ProfileInstitution | null;
	role?: ProfileRole | null;
	religion?: ProfileReligion | null;
	nationality?: ProfileNationality | null;
}

export interface UpdateProfileInput {
	fullName?: string;
	identityNumber?: string;
	gender?: string;
	birthPlace?: string;
	birthDate?: string;
	religionId?: string;
	nationalityId?: string;
	address?: string;
	phoneNumber?: string;
	email?: string;
	photoUrl?: string;
}

export type ProfileChangeStatus = "pending" | "approved" | "rejected";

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

export interface ProfileChangeRequestItem {
	id: string;
	createdAt: string;
	updatedAt: string;
	institutionId: string;
	userId: string;
	profileId: string;
	studentId: string | null;
	fieldName: StudentProfileFieldName;
	oldValue: string | null;
	newValue: string | null;
	status: ProfileChangeStatus;
	reason: string | null;
	rejectionReason: string | null;
	reviewedBy: string | null;
	reviewedAt: string | null;
	user?: {
		id: string;
		email: string;
	} | null;
	reviewer?: {
		id: string;
		email: string;
		profile?: { fullName: string }[] | { fullName: string } | null;
	} | null;
	profile?: {
		id: string;
		fullName: string;
		email: string | null;
	} | null;
	student?: {
		id: string;
		studentNumber: string;
		department?: { id: string; name: string } | null;
	} | null;
}

export interface StudentProfileSnapshot {
	profileId: string;
	studentId: string | null;
	institutionId: string;
	roleName: string;
	fullName: string;
	identityNumber: string | null;
	gender: string | null;
	birthPlace: string | null;
	birthDate: string | null;
	address: string | null;
	phoneNumber: string | null;
	email: string | null;
	photoUrl: string | null;
	studentNumber: string | null;
	departmentId: string | null;
	departmentName: string | null;
	classId: string | null;
	className: string | null;
}

export interface StudentProfileOverview {
	rules: FieldPermissionRule[];
	requests: ProfileChangeRequestItem[];
	options: {
		departments: { id: string; name: string }[];
		classes: { id: string; name: string }[];
	};
	studentProfile: StudentProfileSnapshot;
}

export interface ProfileChangeRequestListResult {
	data: ProfileChangeRequestItem[];
	meta: {
		totalData: number;
		totalPages: number;
		currentPage: number;
		perPage: number;
	};
}

export interface CreateProfileChangeRequestInput {
	fieldName: StudentProfileFieldName;
	newValue: string;
	reason: string;
}

export interface ProfileChangeRequestFilters {
	page?: number;
	limit?: number;
	status?: ProfileChangeStatus;
	search?: string;
}
