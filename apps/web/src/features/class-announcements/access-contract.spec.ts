import { describe, expect, it } from "vitest";
import sidebar from "@/components/app-sidebar.tsx?raw";
import router from "@/router.tsx?raw";
import root from "@/routes/__root.tsx?raw";
import route from "@/routes/_settings/class-announcements/index.tsx?raw";

describe("class announcements access contract", () => {
  it("registers the route and limits the page and navigation item to institution admins", () => {
    expect(route).toContain('path: "/class-announcements"');
    expect(router).toContain("classAnnouncementsRoute");
    expect(root.split("const INSTITUTION_ADMIN_ONLY_PREFIXES = [")[1]?.split("];")[0]).toContain('"/class-announcements"');
    expect(sidebar).toContain('label="Pengumuman Kelas"');
    expect(sidebar.indexOf('label="Pengumuman"')).toBeLessThan(sidebar.indexOf('label="Pengumuman Kelas"'));
  });
});
