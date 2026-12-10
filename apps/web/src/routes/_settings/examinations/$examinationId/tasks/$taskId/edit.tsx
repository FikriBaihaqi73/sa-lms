/* eslint-disable react-refresh/only-export-components */
import { createRoute } from "@tanstack/react-router";
import { ExaminationTaskFormPage } from "@/features/examinations/tasks/ExaminationTaskFormPage";
import { settingsRoute } from "../../../../../settingsLayout";

function ExaminationTaskEditRouteComponent() {
	const { examinationId, taskId } = examinationTaskEditRoute.useParams();
	return <ExaminationTaskFormPage examinationId={examinationId} taskId={taskId} />;
}

export const examinationTaskEditRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examinations/$examinationId/tasks/$taskId/edit",
	component: ExaminationTaskEditRouteComponent,
});
