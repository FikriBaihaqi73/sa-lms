/* eslint-disable react-refresh/only-export-components */
import { createRoute } from "@tanstack/react-router";
import { ModuleDetailPage } from "@/features/modules";
import { settingsRoute } from "../../settingsLayout";

function ModuleDetailRouteComponent() {
	const { moduleId } = moduleDetailRoute.useParams();
	return <ModuleDetailPage moduleId={moduleId} />;
}

export const moduleDetailRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/modules/$moduleId",
	component: ModuleDetailRouteComponent,
});
