const ALLOWED_TAGS = new Set([
	"A",
	"B",
	"BLOCKQUOTE",
	"BR",
	"CODE",
	"EM",
	"H1",
	"H2",
	"H3",
	"I",
	"LI",
	"OL",
	"P",
	"PRE",
	"S",
	"STRONG",
	"U",
	"UL",
]);

const DROP_CONTENT_TAGS = new Set([
	"IFRAME",
	"OBJECT",
	"SCRIPT",
	"STYLE",
	"SVG",
	"TEMPLATE",
]);

function sanitizeNode(node: Node): void {
	for (const child of Array.from(node.childNodes)) {
		if (child.nodeType !== Node.ELEMENT_NODE) continue;

		const element = child as HTMLElement;
		if (DROP_CONTENT_TAGS.has(element.tagName)) {
		element.remove();
			continue;
		}

		sanitizeNode(element);
		if (!ALLOWED_TAGS.has(element.tagName)) {
			element.replaceWith(...Array.from(element.childNodes));
			continue;
		}

		const href = element.tagName === "A" ? element.getAttribute("href") : null;
		for (const attribute of Array.from(element.attributes)) {
			element.removeAttribute(attribute.name);
		}

		if (href && element.tagName === "A") {
			try {
				const url = new URL(href, window.location.origin);
				if (["http:", "https:", "mailto:"].includes(url.protocol)) {
					element.setAttribute("href", href);
					element.setAttribute("rel", "noopener noreferrer");
					element.setAttribute("target", "_blank");
				}
			} catch {
				// Buang href yang tidak valid dan pertahankan teks tautannya.
			}
		}
	}
}

export function sanitizeBookContent(content: string | null | undefined): string {
	if (!content) return "";
	const parsed = new DOMParser().parseFromString(content, "text/html");
	sanitizeNode(parsed.body);
	return parsed.body.innerHTML;
}
