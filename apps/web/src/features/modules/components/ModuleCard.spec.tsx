// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LearningModule } from "../types";
import { ModuleCard } from "./ModuleCard";

const module: LearningModule = {
	id: "book-1", class_subject_id: "cs-1", title: "Buku IPA", description: "", display_order: 1,
	is_published: false, is_locked: false,
};

describe("ModuleCard", () => {
	afterEach(() => cleanup());
	it("opens the book from the card or clear action", () => {
		const onOpen = vi.fn();
		const { unmount } = render(<ModuleCard module={module} onOpen={onOpen} onEditModule={vi.fn()} onDeleteModule={vi.fn()} onTogglePublish={vi.fn()} onToggleLock={vi.fn()} />);
		fireEvent.click(screen.getByRole("link", { name: "Buka buku Buku IPA" }));
		expect(onOpen).toHaveBeenCalledTimes(1);
		unmount();
		render(<ModuleCard module={module} onOpen={onOpen} onEditModule={vi.fn()} onDeleteModule={vi.fn()} onTogglePublish={vi.fn()} onToggleLock={vi.fn()} />);
		fireEvent.click(screen.getByRole("button", { name: /Buka buku/ }));
		expect(onOpen).toHaveBeenCalledTimes(2);
	});

	it("keeps book actions from triggering navigation", () => {
		const onOpen = vi.fn();
		const onEditModule = vi.fn();
		const onDeleteModule = vi.fn();
		const onTogglePublish = vi.fn();
		const onToggleLock = vi.fn();
		render(<ModuleCard module={module} onOpen={onOpen} onEditModule={onEditModule} onDeleteModule={onDeleteModule} onTogglePublish={onTogglePublish} onToggleLock={onToggleLock} />);
		fireEvent.click(screen.getByRole("button", { name: "Publikasikan Buku" }));
		fireEvent.click(screen.getByRole("button", { name: "Kunci Buku" }));
		fireEvent.click(screen.getByRole("button", { name: "Edit" }));
		fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
		expect(onOpen).not.toHaveBeenCalled();
		expect(onTogglePublish).toHaveBeenCalledTimes(1);
		expect(onToggleLock).toHaveBeenCalledTimes(1);
		expect(onEditModule).toHaveBeenCalledTimes(1);
		expect(onDeleteModule).toHaveBeenCalledTimes(1);
	});
});
