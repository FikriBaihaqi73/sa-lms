import { describe, expect, it } from "vitest";
import sidebar from "../../components/app-sidebar.tsx?raw";
import router from "../../router.tsx?raw";
import root from "../../routes/__root.tsx?raw";

describe("examination-types access contract", () => {
	it("registers the route for institution admins only", () => {
		expect(router).toContain("examinationTypesRoute,");
		expect(
			root
				.split("const INSTITUTION_ADMIN_ONLY_PREFIXES = [")[1]
				?.split("];")[0],
		).toContain('"/examination-types"');
		expect(root).toContain(
			"isInstitutionAdminOnlyRoute && !isInstitutionAdmin",
		);
		expect(root.split("const ADMIN_ACCESSIBLE_PREFIXES")[0]).not.toContain(
			'"/examination-types"',
		);
	});
	it("places the admin-only item immediately after Ujian in Penilaian", () => {
		const group = sidebar
			.split('title="Penilaian"')[1]
			?.split("</SidebarNavGroup>")[0];
		expect(group).toMatch(
			/label="Ujian"\s*\/>\s*\)\}\s*\{hasExplicitAdminRole && \(\s*<NavItem\s+to="\/examination-types"[^>]+label="Jenis Ujian"/,
		);
		expect(sidebar.match(/to="\/examination-types"/g)).toHaveLength(1);
	});
});
