import { createRoute } from "@tanstack/react-router";
import { ExaminationTasksPage } from "@/features/examinations/tasks/ExaminationTasksPage";
import { settingsRoute } from "../../../settingsLayout";

function ExaminationTasksRouteComponent() {
	const { examinationId } = examinationTasksRoute.useParams();
	return <ExaminationTasksPage examinationId={examinationId} />;
}

export const examinationTasksRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examinations/$examinationId/tasks",
	component: ExaminationTasksRouteComponent,
});
