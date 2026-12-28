import { createRoute } from "@tanstack/react-router";
import { ExaminationTypesPage } from "@/features/examination-types";
import { settingsRoute } from "../../settingsLayout";

export const examinationTypesRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/examination-types",
	component: ExaminationTypesPage,
});
