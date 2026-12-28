// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TeacherFilterBar } from "./TeacherFilterBar";

describe("TeacherFilterBar", () => {
	it("does not render an export control", () => {
		render(
			<TeacherFilterBar
				search=""
				statusId=""
				specializationId=""
				statuses={[]}
				specializations={[]}
				onSearchChange={vi.fn()}
				onStatusChange={vi.fn()}
				onSpecializationChange={vi.fn()}
			/>,
		);

		expect(screen.queryByText(/ekspor/i)).toBeNull();
	});
});
