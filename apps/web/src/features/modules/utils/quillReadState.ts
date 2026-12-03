export interface QuillReadState {
	isEmpty: boolean;
	text: string;
	charCount: number;
	wordCount: number;
	readingTimeMinutes: number;
}

/**
 * Menghapus tag HTML dari konten Quill untuk mendapatkan teks polos yang bersih.
 */
export function stripHtmlTags(html: string | null | undefined): string {
	if (!html) return "";
	return html
		.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
		.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/\s+/g, " ")
		.trim();
}

/**
 * Membaca status konten (readstate) dari editor Quill untuk validasi kosong
 * serta informasi jumlah karakter, kata, dan estimasi waktu baca.
 */
export function extractQuillReadState(
	html: string | null | undefined,
	plainText?: string,
): QuillReadState {
	const normalizedText =
		plainText !== undefined
			? plainText
					.replace(/\u200B/g, "")
					.replace(/\s+/g, " ")
					.trim()
			: stripHtmlTags(html);

	const isEmpty = normalizedText.length === 0;
	const charCount = normalizedText.length;
	const wordCount = isEmpty
		? 0
		: normalizedText.split(/\s+/).filter(Boolean).length;
	const readingTimeMinutes =
		wordCount === 0 ? 0 : Math.max(1, Math.ceil(wordCount / 200));

	return {
		isEmpty,
		text: normalizedText,
		charCount,
		wordCount,
		readingTimeMinutes,
	};
}
