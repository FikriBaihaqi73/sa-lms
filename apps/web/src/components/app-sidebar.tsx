import { Link, useNavigate } from "@tanstack/react-router";
import {
	Activity,
	Award,
	Bell,
	BookOpen,
	BookOpenCheck,
	Briefcase,
	Building2,
	Calendar,
	CalendarRange,
	ChevronRight,
	Church,
	ClipboardCheck,
	ClipboardList,
	FileText,
	GitFork,
	Globe,
	GraduationCap,
	HeartHandshake,
	KeyRound,
	LogOut,
	type LucideIcon,
	Megaphone,
	Settings2,
	ShieldCheck,
	Tags,
	UserPlus,
	UserRound,
	Users,
	UsersRound,
} from "lucide-react";
import { SidebarNavGroup } from "@/components/sidebar-nav-group";
import { SkyToggle } from "@/components/ui/sky-toggle";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useNotificationStats } from "@/features/notifications/hooks/useNotifications";

export function AppSidebar() {
	const { user, logout } = useAuth();
	const navigate = useNavigate();

	const handleLogout = () => {
		logout();
		navigate({ to: "/login" });
	};

	const role = user?.role?.toLowerCase() || "admin";
	const isSuperadmin = role === "superadmin";
	const isAdmin = role === "admin" || !user?.role;
	const hasExplicitAdminRole = user?.role?.trim().toLowerCase() === "admin";
	const isStudentOrTeacher =
		role === "student" || role === "teacher" || role === "guardian";

	return (
		<aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0c1322] lg:flex">
			{/* Brand Header */}
			<div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-200/80 px-5 dark:border-slate-800/80">
				<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
					<BookOpenCheck className="h-4.5 w-4.5" />
				</span>
				<div>
					<p className="text-xs font-bold leading-none tracking-tight text-slate-900 dark:text-white">
						Sistem Academic
					</p>
					<p className="mt-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">
						{isSuperadmin
							? "Portal Superadmin"
							: isAdmin
								? "Admin Institusi"
								: "Portal Akademik"}
					</p>
				</div>
			</div>

			{/* Navigation */}
			<nav className="flex-1 overflow-y-auto p-3 space-y-4">
				{/* 👑 SUPERADMIN SECTION */}
				{isSuperadmin && (
					<>
						<div>
							<p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
								Sistem & Akses
							</p>
							<div className="space-y-0.5">
								<NavItem to="/users" icon={Users} label="Manajemen Pengguna" />
								<NavItem to="/roles" icon={ShieldCheck} label="Peran" />
								<NavItem to="/permissions" icon={KeyRound} label="Izin" />
								<NavItem
									to="/role-permissions"
									icon={ShieldCheck}
									label="Izin Peran"
								/>
								<NavItem
									to="/activity-logs"
									icon={Activity}
									label="Log Aktivitas"
								/>
								<NavItem to="/settings" icon={Settings2} label="Pengaturan" />
							</div>
						</div>

						<div>
							<p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
								Master Data Global
							</p>
							<div className="space-y-0.5">
								<NavItem
									to="/jenjang-institusi"
									icon={GraduationCap}
									label="Jenjang Institusi"
								/>
								<NavItem to="/religions" icon={Church} label="Agama" />
								<NavItem
									to="/nationalities"
									icon={Globe}
									label="Kewarganegaraan"
								/>
								<NavItem
									to="/academic-statuses"
									icon={BookOpenCheck}
									label="Status Akademik"
								/>
								<NavItem
									to="/employment-statuses"
									icon={Briefcase}
									label="Status Kepegawaian"
								/>
							</div>
						</div>

						<div>
							<p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
								Manajemen Institusi
							</p>
							<div className="space-y-0.5">
								<NavItem
									to="/institutions"
									icon={Briefcase}
									label="Institusi"
								/>
								<NavItem to="/profile" icon={UserRound} label="Profil Saya" />
							</div>
						</div>
					</>
				)}

				{/* 🛠️ INSTITUTION ADMIN SECTION */}
				{isAdmin && !isSuperadmin && (
					<>
						<SidebarNavGroup
							title="Manajemen Pengguna"
							paths={[
								"/users",
								"/referral-codes",
								"/student-guardians",
								"/teachers",
								"/guardians",
								"/profile",
							]}
						>
							<NavItem to="/users" icon={Users} label="Data Pengguna" />
							<NavItem
								to="/referral-codes"
								icon={UserPlus}
								label="Tambah Siswa"
							/>
							<NavItem
								to="/student-guardians"
								icon={UsersRound}
								label="Relasi Wali Siswa"
							/>
							<NavItem to="/teachers" icon={Briefcase} label="Guru" />
							<NavItem
								to="/guardians"
								icon={HeartHandshake}
								label="Wali Murid"
							/>
						</SidebarNavGroup>

						<SidebarNavGroup
							title="Struktur Akademik"
							paths={[
								"/departments",
								"/academic-years",
								"/specializations",
								"/semesters",
								"/settings/classrooms",
								"/classes",
								"/subjects",
								"/class-students",
								"/class-subjects",
								"/subject-prerequisites",
							]}
						>
							<NavItem to="/departments" icon={Building2} label="Departemen" />
							<NavItem
								to="/academic-years"
								icon={BookOpen}
								label="Tahun Ajaran"
							/>
							<NavItem
								to="/specializations"
								icon={Award}
								label="Peminatan & Keahlian"
							/>
							<NavItem to="/semesters" icon={CalendarRange} label="Semester" />
							<NavItem
								to="/settings/classrooms"
								icon={Building2}
								label="Ruang Kelas"
							/>
							<NavItem to="/classes" icon={BookOpenCheck} label="Kelas" />
							<NavItem to="/subjects" icon={BookOpen} label="Mata Pelajaran" />
							<NavItem
								to="/class-students"
								icon={UsersRound}
								label="Kelas Siswa"
							/>
							{hasExplicitAdminRole && (
								<NavItem
									to="/class-subjects"
									icon={BookOpen}
									label="Mata Pelajaran Kelas"
								/>
							)}
							<NavItem
								to="/subject-prerequisites"
								icon={GitFork}
								label="Prasyarat Mata Kuliah"
							/>
						</SidebarNavGroup>

						<SidebarNavGroup
							title="Pembelajaran"
							paths={[
								"/schedules",
								"/teaching-journals",
								"/settings/study-plans",
								"/modules",
								"/settings/assignments",
								"/settings/assignment-submissions",
								"/assignment-types",
							]}
						>
							<NavItem
								to="/schedules"
								icon={Calendar}
								label="Jadwal Pelajaran"
							/>
							{hasExplicitAdminRole && (
								<NavItem
									to="/teaching-journals"
									icon={BookOpenCheck}
									label="Jurnal Mengajar"
								/>
							)}
							<NavItem
								to="/settings/study-plans"
								icon={ClipboardList}
								label="Rencana Studi"
							/>
							<NavItem
								to="/modules"
								icon={BookOpen}
								label="Modul & Konten Materi"
							/>
							<NavItem
								to="/settings/assignments"
								icon={FileText}
								label="Tugas & Submisi"
							/>
							<NavItem
								to="/settings/assignment-submissions"
								icon={ClipboardCheck}
								label="Pengumpulan Tugas"
							/>
							<NavItem
								to="/assignment-types"
								icon={BookOpen}
								label="Jenis Tugas"
							/>
						</SidebarNavGroup>

						<SidebarNavGroup
							title="Kehadiran"
							paths={[
								"/attendance-statuses",
								"/attendance-schedules",
								"/attendances",
							]}
						>
							{hasExplicitAdminRole && (
								<NavItem
									to="/attendance-statuses"
									icon={ClipboardCheck}
									label="Status Kehadiran"
								/>
							)}
							{hasExplicitAdminRole && (
								<NavItem
									to="/attendance-schedules"
									icon={Calendar}
									label="Tambah Absensi"
								/>
							)}
							{hasExplicitAdminRole && (
								<NavItem
									to="/attendances"
									icon={ClipboardCheck}
									label="Presensi & Absensi"
								/>
							)}
						</SidebarNavGroup>

						<SidebarNavGroup
							title="Penilaian"
							paths={[
								"/grades",
								"/examinations",
								"/examination-types",
								"/student-grades",
								"/examination-scores",
								"/study-results",
							]}
						>
							<NavItem to="/grades" icon={Award} label="Standar Penilaian" />
							{hasExplicitAdminRole && (
								<NavItem to="/examinations" icon={FileText} label="Ujian" />
							)}
							{hasExplicitAdminRole && (
								<NavItem
									to="/examination-types"
									icon={Tags}
									label="Jenis Ujian"
								/>
							)}
							{hasExplicitAdminRole && (
								<NavItem
									to="/student-grades"
									icon={Award}
									label="Nilai Siswa"
								/>
							)}
							{hasExplicitAdminRole && (
								<NavItem
									to="/examination-scores"
									icon={Award}
									label="Nilai Ujian"
								/>
							)}
							<NavItem
								to="/study-results"
								icon={GraduationCap}
								label="Hasil Belajar Siswa"
							/>
						</SidebarNavGroup>

						<SidebarNavGroup
							title="Sistem & Pengaturan"
							paths={[
								"/announcements",
								"/class-announcements",
								"/notifications",
								"/profile-approvals",
								"/activity-logs",
								"/settings",
								"/profile",
							]}
						>
							<NavItem
								to="/announcements"
								icon={Megaphone}
								label="Pengumuman"
							/>
							<NavItem
								to="/class-announcements"
								icon={Megaphone}
								label="Pengumuman Kelas"
							/>
							<NavItem to="/notifications" icon={Bell} label="Notifikasi" />
							<NavItem
								to="/profile-approvals"
								icon={ShieldCheck}
								label="Persetujuan Profil"
							/>
							<NavItem
								to="/activity-logs"
								icon={Activity}
								label="Log Aktivitas"
							/>
							<NavItem to="/settings" icon={Settings2} label="Pengaturan" />
							<NavItem to="/profile" icon={UserRound} label="Profil Saya" />
						</SidebarNavGroup>
					</>
				)}

				{/* 🎓 STUDENT / TEACHER SECTION */}
				{isStudentOrTeacher && (
					<>
						<div>
							<p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
								Profil Saya
							</p>
							<div className="space-y-0.5">
								<NavItem to="/profile" icon={UserRound} label="Profil Saya" />
							</div>
						</div>

						<div>
							<p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
								Akademik & Penilaian
							</p>
							<div className="space-y-0.5">
								<NavItem to="/grades" icon={Award} label="Standar Penilaian" />
							</div>
						</div>
					</>
				)}
			</nav>

			{/* User Profile Footer */}
			<div className="mt-auto shrink-0 border-t border-slate-200/80 p-3 dark:border-slate-800/80">
				<div className="flex items-center gap-2">
					<Link
						to="/profile"
						className="flex flex-1 items-center gap-2.5 min-w-0 hover:opacity-85 transition-opacity"
					>
						<span className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow-xs">
							{user?.name?.slice(0, 2).toUpperCase() || "SA"}
						</span>
						<div className="min-w-0 flex-1">
							<p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
								{user?.name ||
									(isSuperadmin ? "Superadmin" : "Admin Institusi")}
							</p>
							<p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
								{user?.email || "admin@nexora.com"}
							</p>
						</div>
					</Link>
					<button
						type="button"
						onClick={handleLogout}
						title="Keluar dari sistem"
						className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition"
					>
						<LogOut className="h-4 w-4" />
					</button>
				</div>
			</div>
		</aside>
	);
}

function NavItem({
	to,
	icon: Icon,
	label,
}: {
	to: string;
	icon: LucideIcon;
	label: string;
}) {
	return (
		<Link
			to={to}
			activeProps={{
				className:
					"bg-blue-50 text-blue-600 dark:bg-blue-600/15 dark:text-blue-400 font-medium",
			}}
			className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200 transition-colors"
		>
			<Icon className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300" />
			<span className="truncate">{label}</span>
			<ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 opacity-30" />
		</Link>
	);
}

export function AppTopbar() {
	const { user } = useAuth();
	const role = user?.role?.toLowerCase() ?? "";
	const canViewNotifications = role === "admin" || role === "superadmin";
	const { data: notificationStats } =
		useNotificationStats(canViewNotifications);
	const unreadCount = notificationStats?.unread ?? 0;

	return (
		<header className="flex h-16 shrink-0 items-center justify-end gap-3 border-b border-slate-200/80 bg-white px-5 dark:border-slate-800/80 dark:bg-[#0c1322]">
			<SkyToggle />
			{canViewNotifications && (
				<Link
					to="/notifications"
					aria-label="Notifikasi"
					title="Notifikasi"
					className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-slate-800/60 transition-colors"
				>
					{unreadCount > 0 && (
						<span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#0c1322]">
							{unreadCount > 99 ? "99+" : unreadCount}
						</span>
					)}
					<Bell className="h-4 w-4" />
				</Link>
			)}
			<Link
				to="/profile"
				className="flex items-center gap-2.5 hover:opacity-85 transition-opacity"
			>
				<span className="flex h-7.5 w-7.5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white shadow-xs">
					{user?.name?.slice(0, 2).toUpperCase() || "SA"}
				</span>
				<span className="text-xs font-medium text-slate-700 dark:text-slate-200 hidden sm:inline-block">
					{user?.name || "Admin Institusi"}
				</span>
			</Link>
		</header>
	);
}
