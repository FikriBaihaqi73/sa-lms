import { ClassAnnouncementsPage } from "@/features/class-announcements";
import { createRoute } from "@tanstack/react-router";
import { settingsRoute } from "../../settingsLayout";

export const classAnnouncementsRoute = createRoute({ getParentRoute: () => settingsRoute, path: "/class-announcements", component: ClassAnnouncementsPage });
