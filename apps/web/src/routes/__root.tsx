import {
	createRootRoute,
	Outlet,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { AppSidebar, AppTopbar } from "@/components/app-sidebar";
import { useAuth } from "@/features/auth/hooks/useAuth";

export const rootRoute = createRootRoute({
	component: RootLayout,
});

// Pages restricted strictly to Superadmin
const SUPERADMIN_ONLY_PREFIXES = [
	"/roles",
	"/permissions",
	"/role-permissions",
	"/jenjang-institusi",
	"/religions",
	"/nationalities",
	"/academic-statuses",
	"/employment-statuses",
	"/institutions",
	"/superadmin",
];

// Pages accessible by Superadmin & Admin
const ADMIN_ACCESSIBLE_PREFIXES = [
	"/users",
	"/activity-logs",
	"/settings",
	"/notifications",
	"/profile-approvals",
];

// Student records belong to the institution owner/admin area, not Superadmin.
const INSTITUTION_ADMIN_ONLY_PREFIXES = [
	"/students",
	"/referral-codes",
	"/class-students",
	"/student-guardians",
	"/teachers",
	"/semesters",
	// Academic years are institution-owned data, so Superadmin has no access.
	"/academic-years",
	"/departments",
	"/subjects",
	"/specializations",
	"/specialization-statuses",
	"/assignment-types",
	"/class-subjects",
	"/schedules",
	"/teaching-journals",
	"/attendances",
	"/attendance-schedules",
	"/examinations",
	"/examination-types",
	"/student-grades",
	"/examination-scores",
	"/attendance-statuses",
	"/subject-prerequisites",
	"/settings/classrooms",
	"/settings/study-plans",
	"/settings/assignments",
	"/settings/assignment-submissions",
	"/assignments",
	"/modules",
	"/study-results",
	"/announcements",
	"/class-announcements",
];

function AccessDenied({ message }: { message: string }) {
	return (
		<div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-900">
			<AppSidebar />
			<div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden">
				<AppTopbar />
				<main className="flex-1 overflow-y-auto p-6">
					<div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900/50 dark:bg-slate-900">
						<p className="text-lg font-bold text-slate-900 dark:text-slate-50">
							403 — Akses ditolak
						</p>
						<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
							{message}
						</p>
					</div>
				</main>
			</div>
		</div>
	);
}

function RootLayout() {
	const { isAuthenticated, isLoading, user } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();

	const isAuthPage =
		location.pathname === "/login" || location.pathname === "/register";
	useEffect(() => {
		if (!isLoading && !isAuthenticated && !isAuthPage) {
			navigate({ to: "/login" });
		}
	}, [isAuthenticated, isLoading, isAuthPage, navigate]);

	if (isAuthPage) {
		return <Outlet />;
	}

	if (isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-900">
				<div className="text-sm font-semibold text-slate-500">
					Memuat sesi...
				</div>
			</div>
		);
	}

	if (!isAuthenticated) {
		return null;
	}

	const role = user?.role?.toLowerCase() ?? null;
	const isSuperadmin = role === "superadmin";
	const isAdmin = role === "admin";
	const isInstitutionAdmin = role === "admin";
	const hasExplicitAdminRole = user?.role?.trim().toLowerCase() === "admin";

	if (
		location.pathname.startsWith("/class-subjects") &&
		!hasExplicitAdminRole
	) {
		return (
			<AccessDenied message="Halaman ini membutuhkan hak akses Admin Institusi." />
		);
	}

	if (
		location.pathname.startsWith("/student-grades") &&
		!hasExplicitAdminRole
	) {
		return (
			<AccessDenied message="Halaman ini membutuhkan hak akses Admin Institusi." />
		);
	}

	// Superadmin manages platform globally; academic grading standards are institution-scoped
	if (location.pathname.startsWith("/grades") && isSuperadmin) {
		return (
			<AccessDenied message="Halaman Standar Penilaian dikelola khusus pada lingkup institusi (Admin Institusi dan Guru)." />
		);
	}

	// Superadmin-only global master data & system access
	const isSuperadminOnlyRoute = SUPERADMIN_ONLY_PREFIXES.some((prefix) =>
		location.pathname.startsWith(prefix),
	);
	if (isSuperadminOnlyRoute && !isSuperadmin) {
		return (
			<AccessDenied
				message={`Halaman ini dikhususkan untuk Superadmin. Peran Anda (${role}) tidak memiliki hak akses.`}
			/>
		);
	}

	const isInstitutionAdminOnlyRoute = INSTITUTION_ADMIN_ONLY_PREFIXES.some(
		(prefix) => location.pathname.startsWith(prefix),
	);
	if (isInstitutionAdminOnlyRoute && !isInstitutionAdmin) {
		return (
			<AccessDenied
				message={`Halaman ini membutuhkan hak akses Admin Institusi. Peran Anda (${role}) tidak memiliki hak akses.`}
			/>
		);
	}

	// Admin-level management routes (Users, Logs, Settings)
	const isAdminLevelRoute = ADMIN_ACCESSIBLE_PREFIXES.some((prefix) =>
		location.pathname.startsWith(prefix),
	);
	if (isAdminLevelRoute && !isAdmin && !isSuperadmin) {
		return (
			<AccessDenied
				message={`Halaman ini membutuhkan hak akses Admin. Peran Anda (${role}) tidak memiliki hak akses.`}
			/>
		);
	}

	return (
		<div className="flex h-screen w-full overflow-hidden bg-[#F1F5F9] dark:bg-[#0B1220]">
			<AppSidebar />
			<div className="flex min-w-0 flex-1 flex-col h-full overflow-hidden">
				<AppTopbar />
				<div className="min-h-0 flex-1 overflow-y-auto">
					<Outlet />
				</div>
			</div>
		</div>
	);
}
