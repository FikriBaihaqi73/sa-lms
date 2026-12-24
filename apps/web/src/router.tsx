import { createRouter } from "@tanstack/react-router";
import { rootRoute } from "./routes/__root";
import { academicStatusesRoute } from "./routes/_settings/academic-statuses/index";
import { academicYearsRoute } from "./routes/_settings/academic-years/index";
import { activityLogsRoute } from "./routes/_settings/activity-logs";
import { announcementsRoute } from "./routes/_settings/announcements/index";
import { assignmentSubmissionsRoute } from "./routes/_settings/assignment-submissions/index";
import { assignmentTypesRoute } from "./routes/_settings/assignment-types/index";
import { assignmentsRoute } from "./routes/_settings/assignments/index";
import { attendanceSchedulesRoute } from "./routes/_settings/attendance-schedules/index";
import { attendanceStatusesRoute } from "./routes/_settings/attendance-statuses/index";
import { attendancesRoute } from "./routes/_settings/attendances/index";
import { classAnnouncementsRoute } from "./routes/_settings/class-announcements/index";
import { classStudentsRoute } from "./routes/_settings/class-students/index";
import { classSubjectsRoute } from "./routes/_settings/class-subjects/index";
import { classesRoute } from "./routes/_settings/classes/index";
import { classroomsRoute } from "./routes/_settings/classrooms/index";
import { departmentsRoute } from "./routes/_settings/departments/index";
import { employmentStatusesRoute } from "./routes/_settings/employment-statuses/index";
import { examinationScoreParticipantsRoute } from "./routes/_settings/examination-scores/$examinationId";
import { examinationScoresRoute } from "./routes/_settings/examination-scores/index";
import { examinationTypesRoute } from "./routes/_settings/examination-types/index";
import { examinationTasksRoute } from "./routes/_settings/examinations/$examinationId/tasks";
import { examinationTaskEditRoute } from "./routes/_settings/examinations/$examinationId/tasks/$taskId/edit";
import { examinationTaskSubmissionsRoute } from "./routes/_settings/examinations/$examinationId/tasks/$taskId/submissions";
import { examinationTaskCreateRoute } from "./routes/_settings/examinations/$examinationId/tasks/create";
import { examinationsRoute } from "./routes/_settings/examinations/index";
import { gradesRoute } from "./routes/_settings/grades/index";
import { institutionLevelsRoute } from "./routes/_settings/jenjang-institusi/index";
import { moduleDetailRoute } from "./routes/_settings/modules/$moduleId";
import { moduleChapterRoute } from "./routes/_settings/modules/$moduleId.chapters.$chapterId";
import { moduleCreateRoute } from "./routes/_settings/modules/create";
import { modulesRoute } from "./routes/_settings/modules/index";
import { nationalitiesRoute } from "./routes/_settings/nationalities/index";
import { notificationsRoute } from "./routes/_settings/notifications/index";
import { permissionsRoute } from "./routes/_settings/permissions/index";
import { profileApprovalsRoute } from "./routes/_settings/profile-approvals/index";
import { profileRoute } from "./routes/_settings/profile/index";
import { profileApprovalsRoute } from "./routes/_settings/profile-approvals/index";
import { religionsRoute } from "./routes/_settings/religions/index";
import { rolePermissionsRoute } from "./routes/_settings/role-permissions/index";
import { rolesRoute } from "./routes/_settings/roles/index";
import { schedulesRoute } from "./routes/_settings/schedules/index";
import { semestersRoute } from "./routes/_settings/semesters/index";
import { settingsRouteDef } from "./routes/_settings/settings/index";
import { studentGradesRoute } from "./routes/_settings/student-grades/index";
import { studyPlansRoute } from "./routes/_settings/study-plans/index";
import { studyResultsRoute } from "./routes/_settings/study-results/index";
import { subjectPrerequisitesRoute } from "./routes/_settings/subject-prerequisites/index";
import { subjectsRoute } from "./routes/_settings/subjects/index";
import { teachersRoute } from "./routes/_settings/teachers/index";
import { teachingJournalsRoute } from "./routes/_settings/teaching-journals/index";
import { usersRoute } from "./routes/_settings/users/index";
import { indexRoute } from "./routes/_user/index";
import { guardiansRoute } from "./routes/guardians/index";
import { institutionsRoute } from "./routes/institutions/index";
import { loginRoute } from "./routes/login/index";
import { referralCodesRoute } from "./routes/referral-codes/index";
import { registerRoute } from "./routes/register/index";
import { settingsRoute } from "./routes/settingsLayout";
import {
	specializationStatusesRoute,
	specializationsRoute,
} from "./routes/specialization-statuses/index";
import { studentGuardiansRoute } from "./routes/student-guardians/index";
import { studentsRoute } from "./routes/students/index";
import { studyPlansAliasRoute } from "./routes/study-plans/index";
import { userRoute } from "./routes/userLayout";

const settingsTree = settingsRoute.addChildren([
	rolesRoute,
	permissionsRoute,
	activityLogsRoute,
	gradesRoute,
	studentGradesRoute,
	rolePermissionsRoute,
	institutionLevelsRoute,
	usersRoute,
	nationalitiesRoute,
	academicStatusesRoute,
	employmentStatusesRoute,
	religionsRoute,
	settingsRouteDef,
	specializationStatusesRoute,
	specializationsRoute,
	attendanceStatusesRoute,
	attendanceSchedulesRoute,
	assignmentTypesRoute,
	profileRoute,
	profileApprovalsRoute,
	teachersRoute,
	departmentsRoute,
	academicYearsRoute,
	classesRoute,
	classStudentsRoute,
	classAnnouncementsRoute,
	classSubjectsRoute,
	subjectPrerequisitesRoute,
	semestersRoute,
	schedulesRoute,
	teachingJournalsRoute,
	attendancesRoute,
	examinationsRoute,
	examinationTypesRoute,
	examinationTasksRoute,
	examinationTaskCreateRoute,
	examinationTaskEditRoute,
	examinationTaskSubmissionsRoute,
	examinationScoresRoute,
	examinationScoreParticipantsRoute,
	subjectsRoute,
	classroomsRoute,
	studyPlansRoute,
	studyResultsRoute,
	assignmentsRoute,
	assignmentSubmissionsRoute,
	modulesRoute,
	moduleCreateRoute,
	moduleDetailRoute,
	moduleChapterRoute,
	announcementsRoute,
	notificationsRoute,
]);

const userTree = userRoute.addChildren([indexRoute]);

const routeTree = rootRoute.addChildren([
	settingsTree,
	userTree,
	institutionsRoute,
	studentsRoute,
	referralCodesRoute,
	studentGuardiansRoute,
	guardiansRoute,
	loginRoute,
	registerRoute,
	studyPlansAliasRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
