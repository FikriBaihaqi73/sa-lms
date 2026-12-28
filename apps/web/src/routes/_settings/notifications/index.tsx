import { createRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/features/notifications";
import { settingsRoute } from "../../settingsLayout";

export const notificationsRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/notifications",
	component: NotificationsPage,
});
