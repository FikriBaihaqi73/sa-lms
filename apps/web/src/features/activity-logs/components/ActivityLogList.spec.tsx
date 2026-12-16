// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useActivityLogs } from "../hooks/use-activity-logs";
import { ActivityLogList } from "./ActivityLogList";

vi.mock("../hooks/use-activity-logs", () => ({
	useActivityLogs: vi.fn(),
}));

describe("ActivityLogList", () => {
	afterEach(cleanup);

	it("does not render export controls", () => {
		vi.mocked(useActivityLogs).mockReturnValue({
			data: undefined,
			isLoading: false,
			isError: false,
		} as ReturnType<typeof useActivityLogs>);

		render(<ActivityLogList />);

		expect(screen.queryByText(/ekspor/i)).toBeNull();
	});
});
