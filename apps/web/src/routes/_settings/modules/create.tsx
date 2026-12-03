import { createRoute } from "@tanstack/react-router";
import { ModuleCreatePage } from "@/features/modules";
import { settingsRoute } from "../../settingsLayout";

export const moduleCreateRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/modules/create",
	component: ModuleCreatePage,
});
