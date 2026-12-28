import { createRoute } from "@tanstack/react-router";
import { ExaminationScoresListPage } from "@/features/examination-scores/components/ExaminationScoresListPage";
import { settingsRoute } from "../../settingsLayout";

export const examinationScoresRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examination-scores",
	component: ExaminationScoresListPage,
});
