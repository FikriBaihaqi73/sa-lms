/* eslint-disable react-refresh/only-export-components */
import { createRoute } from "@tanstack/react-router";
import { ModuleChapterPage } from "@/features/modules/components/ModuleChapterPage";
import { settingsRoute } from "../../settingsLayout";

function ModuleChapterRouteComponent() {
	const { moduleId, chapterId } = moduleChapterRoute.useParams();
	const { edit } = moduleChapterRoute.useSearch();
	return <ModuleChapterPage key={`${moduleId}/${chapterId}`} moduleId={moduleId} chapterId={chapterId} initialEdit={edit} />;
}

export const moduleChapterRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/modules/$moduleId/chapters/$chapterId",
	validateSearch: (search: Record<string, unknown>) => ({ edit: search.edit === true || search.edit === "true" }),
	component: ModuleChapterRouteComponent,
});
