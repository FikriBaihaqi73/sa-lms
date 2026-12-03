import { describe, expect, it } from "vitest";
import { sanitizeBookContent } from "./sanitizeBookContent";

describe("sanitizeBookContent", () => {
	it("keeps rich text formatting while stripping executable markup", () => {
		const html = sanitizeBookContent(
			'<h2 onclick="alert(1)">Bab 1</h2><p><strong>Isi</strong><script>alert(1)</script></p>',
		);

		expect(html).toContain("<h2>Bab 1</h2>");
		expect(html).toContain("<strong>Isi</strong>");
		expect(html).not.toContain("onclick");
		expect(html).not.toContain("script");
	});

	it("removes unsafe links and preserves safe links", () => {
		const html = sanitizeBookContent(
			'<p><a href="javascript:alert(1)">unsafe</a> <a href="https://example.com">safe</a></p>',
		);

		expect(html).toContain('href="https://example.com"');
		expect(html).not.toContain("javascript:");
		expect(html).toContain("unsafe</a>");
	});
});
