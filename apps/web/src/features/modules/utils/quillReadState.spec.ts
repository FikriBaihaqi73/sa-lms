import { describe, expect, it } from "vitest";
import { extractQuillReadState, stripHtmlTags } from "./quillReadState";

describe("quillReadState utilities", () => {
	it("treats empty, null, undefined, and Quill default empty markup as empty", () => {
		expect(extractQuillReadState("").isEmpty).toBe(true);
		expect(extractQuillReadState(null).isEmpty).toBe(true);
		expect(extractQuillReadState(undefined).isEmpty).toBe(true);
		expect(extractQuillReadState("<p><br></p>").isEmpty).toBe(true);
		expect(extractQuillReadState("<p>  &nbsp; \n </p>").isEmpty).toBe(true);
		expect(extractQuillReadState("<p><br></p>", "   \n ").isEmpty).toBe(true);
	});

	it("computes wordCount, charCount, and readingTimeMinutes for non-empty HTML", () => {
		const state = extractQuillReadState(
			"<h2>Bab 1</h2><p>Pengantar <strong>Algoritma</strong> &amp; Struktur Data.</p>",
		);

		expect(state.isEmpty).toBe(false);
		expect(state.text).toBe("Bab 1 Pengantar Algoritma & Struktur Data.");
		expect(state.wordCount).toBe(7);
		expect(state.charCount).toBe(state.text.length);
		expect(state.readingTimeMinutes).toBe(1);
	});

	it("stripHtmlTags removes tags and normalizes whitespace", () => {
		expect(
			stripHtmlTags("<p>Halo&nbsp;<strong>Dunia</strong></p><p>Belajar</p>"),
		).toBe("Halo Dunia Belajar");
	});
});
