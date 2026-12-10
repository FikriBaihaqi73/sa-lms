/* eslint-disable react-refresh/only-export-components */
import { createRoute } from "@tanstack/react-router";
import { ExaminationTaskFormPage } from "@/features/examinations/tasks/ExaminationTaskFormPage";
import { settingsRoute } from "../../../../settingsLayout";

function ExaminationTaskCreateRouteComponent() {
	const { examinationId } = examinationTaskCreateRoute.useParams();
	return <ExaminationTaskFormPage examinationId={examinationId} />;
}

export const examinationTaskCreateRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examinations/$examinationId/tasks/create",
	component: ExaminationTaskCreateRouteComponent,
});
