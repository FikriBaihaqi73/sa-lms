import { createRoute } from "@tanstack/react-router";
import { ProfileChangeApprovalsPage } from "@/features/profile/components/ProfileChangeApprovalsPage";
import { settingsRoute } from "../../settingsLayout";

export const profileApprovalsRoute = createRoute({
	getParentRoute: () => settingsRoute,
	path: "/profile-approvals",
	component: ProfileChangeApprovalsPage,
});
