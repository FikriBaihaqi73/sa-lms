// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarNavGroup } from "./sidebar-nav-group";

const { locationMock } = vi.hoisted(() => ({
	locationMock: vi.fn(() => ({ pathname: "/dashboard" })),
}));

vi.mock("@tanstack/react-router", () => ({
	useLocation: locationMock,
}));

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

beforeEach(() => {
	locationMock.mockReset();
	locationMock.mockReturnValue({ pathname: "/dashboard" });
});

function renderGroup(paths = ["/users"]) {
	return render(
		<SidebarNavGroup title="Pengguna" paths={paths}>
			<a href="/users">Data Pengguna</a>
		</SidebarNavGroup>,
	);
}

describe("SidebarNavGroup", () => {
	it("starts closed when no child route is active", () => {
		renderGroup();

		const header = screen.getByRole("button", { name: "Pengguna" });
		const groupRegion = document.getElementById(
			header.getAttribute("aria-controls") ?? "",
		);

		expect(header.getAttribute("aria-expanded")).toBe("false");
		expect(groupRegion?.getAttribute("aria-hidden")).toBe("true");
		expect(groupRegion?.hasAttribute("inert")).toBe(true);
		expect(groupRegion?.className).toContain("grid-rows-[0fr]");
		expect(groupRegion?.className).toContain("opacity-0");
		expect(groupRegion?.className).toContain("pointer-events-none");
	});

	it("starts open when a nested child route is active", () => {
		locationMock.mockReturnValue({ pathname: "/users/123" });
		renderGroup();

		const header = screen.getByRole("button", { name: "Pengguna" });
		const groupRegion = document.getElementById(
			header.getAttribute("aria-controls") ?? "",
		);

		expect(header.getAttribute("aria-expanded")).toBe("true");
		expect(groupRegion?.getAttribute("aria-hidden")).toBe("false");
		expect(groupRegion?.hasAttribute("inert")).toBe(false);
		expect(groupRegion?.className).toContain("grid-rows-[1fr]");
		expect(groupRegion?.className).toContain("opacity-100");
	});

	it("toggles visibility, chevron rotation, and aria-expanded when the header is clicked", () => {
		renderGroup();
		const header = screen.getByRole("button", { name: "Pengguna" });
		const groupRegion = document.getElementById(
			header.getAttribute("aria-controls") ?? "",
		);
		const chevron = header.querySelector("svg");

		expect(chevron?.getAttribute("class")).toContain("rotate-0");

		act(() => fireEvent.click(header));
		expect(header.getAttribute("aria-expanded")).toBe("true");
		expect(groupRegion?.getAttribute("aria-hidden")).toBe("false");
		expect(groupRegion?.className).toContain("grid-rows-[1fr]");
		expect(chevron?.getAttribute("class")).toContain("rotate-90");

		act(() => fireEvent.click(header));
		expect(header.getAttribute("aria-expanded")).toBe("false");
		expect(groupRegion?.getAttribute("aria-hidden")).toBe("true");
		expect(groupRegion?.className).toContain("grid-rows-[0fr]");
		expect(chevron?.getAttribute("class")).toContain("rotate-0");
	});

	it("opens when navigation changes to a child route", () => {
		const view = renderGroup();
		locationMock.mockReturnValue({ pathname: "/users/123" });
		view.rerender(
			<SidebarNavGroup title="Pengguna" paths={["/users"]}>
				<a href="/users">Data Pengguna</a>
			</SidebarNavGroup>,
		);

		expect(
			screen
				.getByRole("button", { name: "Pengguna" })
				.getAttribute("aria-expanded"),
		).toBe("true");
	});

	it("does not render a group without rendered children", () => {
		const { container } = render(
			<SidebarNavGroup title="Kosong" paths={["/empty"]}>
				{false}
			</SidebarNavGroup>,
		);

		expect(container.innerHTML).toBe("");
	});

	it("keeps closed children out of the focus and pointer order", () => {
		renderGroup();
		const child = screen.getByText("Data Pengguna") as HTMLAnchorElement;

		expect(child.closest("[inert]")).not.toBeNull();
		expect(child.closest(".pointer-events-none")).not.toBeNull();
	});
});
