/* eslint-disable react-refresh/only-export-components */
import { createRoute } from "@tanstack/react-router";
import { ExaminationTaskSubmissionsPage } from "@/features/examinations/tasks/ExaminationTaskSubmissionsPage";
import { settingsRoute } from "../../../../../settingsLayout";

function ExaminationTaskSubmissionsRouteComponent() {
	const { examinationId, taskId } = examinationTaskSubmissionsRoute.useParams();
	return (
		<ExaminationTaskSubmissionsPage
			examinationId={examinationId}
			taskId={taskId}
		/>
	);
}

export const examinationTaskSubmissionsRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examinations/$examinationId/tasks/$taskId/submissions",
	component: ExaminationTaskSubmissionsRouteComponent,
});
