/* eslint-disable react-refresh/only-export-components */
import { createRoute } from "@tanstack/react-router";
import { ExaminationParticipantsPage } from "@/features/examination-scores/components/ExaminationParticipantsPage";
import { settingsRoute } from "../../settingsLayout";

function ExaminationScoreParticipantsRoute() {
	const { examinationId } = examinationScoreParticipantsRoute.useParams();
	return <ExaminationParticipantsPage examinationId={examinationId} />;
}

export const examinationScoreParticipantsRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examination-scores/$examinationId",
	component: ExaminationScoreParticipantsRoute,
});
