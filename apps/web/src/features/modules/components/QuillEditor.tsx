import { Eye, PencilLine } from "lucide-react";
import Quill from "quill";
import "quill/dist/quill.snow.css";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
	extractQuillReadState,
	type QuillReadState,
} from "../utils/quillReadState";

interface QuillEditorProps {
	value: string;
	onChange: (html: string, readState: QuillReadState) => void;
	onReadStateChange?: (readState: QuillReadState) => void;
	readOnly?: boolean;
	onToggleReadOnly?: (nextReadOnly: boolean) => void;
	placeholder?: string;
	error?: string;
	id?: string;
}

const TOOLBAR_OPTIONS = [
	[{ header: [1, 2, 3, false] }],
	["bold", "italic", "underline", "strike"],
	[{ list: "ordered" }, { list: "bullet" }],
	["blockquote", "code-block", "link"],
	["clean"],
];

export const QuillEditor: React.FC<QuillEditorProps> = ({
	value,
	onChange,
	onReadStateChange,
	readOnly = false,
	onToggleReadOnly,
	placeholder = "Tulis ringkasan materi, tujuan pembelajaran, atau instruksi modul di sini...",
	error,
	id = "module-quill-editor",
}) => {
	const hostRef = useRef<HTMLDivElement | null>(null);
	const quillRef = useRef<Quill | null>(null);
	const onChangeRef = useRef(onChange);
	const onReadStateChangeRef = useRef(onReadStateChange);
	const initialValueRef = useRef(value);
	const initialReadOnlyRef = useRef(readOnly);
	const [isFallbackMode, setIsFallbackMode] = useState(false);
	const [readState, setReadState] = useState<QuillReadState>(() =>
		extractQuillReadState(value),
	);

	useEffect(() => {
		onChangeRef.current = onChange;
		onReadStateChangeRef.current = onReadStateChange;
	}, [onChange, onReadStateChange]);

	useEffect(() => {
		const host = hostRef.current;
		if (!host) return;

		host.innerHTML = "";
		const editorEl = document.createElement("div");
		host.appendChild(editorEl);

		try {
			const quill = new Quill(editorEl, {
				theme: "snow",
				readOnly: initialReadOnlyRef.current,
				placeholder,
				modules: {
					toolbar: TOOLBAR_OPTIONS,
				},
			});

			quillRef.current = quill;

			const initialVal = initialValueRef.current;
			if (initialVal && initialVal !== "<p><br></p>") {
				quill.clipboard.dangerouslyPasteHTML(initialVal);
			}

			const initialState = extractQuillReadState(
				quill.root.innerHTML,
				quill.getText(),
			);
			setReadState(initialState);
			onReadStateChangeRef.current?.(initialState);

			const handleTextChange = () => {
				const html = quill.root.innerHTML;
				const plainText = quill.getText();
				const nextState = extractQuillReadState(html, plainText);
				setReadState(nextState);
				onReadStateChangeRef.current?.(nextState);
				onChangeRef.current(nextState.isEmpty ? "" : html, nextState);
			};

			quill.on("text-change", handleTextChange);

			return () => {
				quill.off("text-change", handleTextChange);
				quillRef.current = null;
				host.innerHTML = "";
			};
		} catch {
			// Fallback bersih untuk lingkungan headless test (jsdom) bila API DOM Selection tidak tersedia
			setIsFallbackMode(true);
			return () => {
				host.innerHTML = "";
			};
		}
	}, [placeholder]);

	// Sinkronkan mode baca (readstate: readOnly vs editable)
	useEffect(() => {
		const quill = quillRef.current;
		if (quill) {
			quill.enable(!readOnly);
		}
	}, [readOnly]);

	// Sinkronkan nilai eksternal (misal reset form)
	useEffect(() => {
		const quill = quillRef.current;
		if (!quill) {
			const nextState = extractQuillReadState(value);
			setReadState(nextState);
			onReadStateChangeRef.current?.(nextState);
			return;
		}
		const currentHtml = quill.root.innerHTML;
		if (value && value !== currentHtml) {
			quill.clipboard.dangerouslyPasteHTML(value);
			return;
		}
		if (!value && currentHtml !== "<p><br></p>") {
			quill.setText("");
		}
	}, [value]);

	const handleFallbackChange = (rawText: string) => {
		const html = rawText.trim() ? `<p>${rawText}</p>` : "";
		const nextState = extractQuillReadState(html, rawText);
		setReadState(nextState);
		onReadStateChangeRef.current?.(nextState);
		onChange(nextState.isEmpty ? "" : html, nextState);
	};

	return (
		<div className="space-y-2">
			{/* Editor Header Bar: Label & Readstate Mode Switch */}
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<span className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-slate-300">
						Konten & Deskripsi Modul <span className="text-rose-500">*</span>
					</span>
					<span
						data-testid="quill-readstate-badge"
						className={`inline-flex items-center border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
							readState.isEmpty
								? "border-amber-300/80 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300"
								: "border-emerald-300/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300"
						}`}
					>
						{readState.isEmpty ? "Readstate: Kosong" : "Readstate: Terisi"}
					</span>
				</div>

				{onToggleReadOnly && (
					<button
						type="button"
						onClick={() => onToggleReadOnly(!readOnly)}
						className="inline-flex items-center gap-1.5 border border-neutral-300 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
					>
						{readOnly ? (
							<>
								<PencilLine className="size-3.5" />
								<span>Kembali ke Mode Edit</span>
							</>
						) : (
							<>
								<Eye className="size-3.5" />
								<span>Pratinjau Read-Only</span>
							</>
						)}
					</button>
				)}
			</div>

			{/* Boxy Soft Neutral Quill Container */}
			<div
				className={`quill-boxy-wrapper border bg-white transition-colors dark:bg-[#111824] ${
					error
						? "border-rose-400 dark:border-rose-700"
						: "border-neutral-300 focus-within:border-neutral-500 dark:border-slate-700/80 dark:focus-within:border-slate-500"
				}`}
			>
				{isFallbackMode ? (
					<textarea
						id={id}
						aria-label="Konten & Deskripsi Modul"
						rows={12}
						readOnly={readOnly}
						value={readState.text}
						onChange={(e) => handleFallbackChange(e.target.value)}
						placeholder={placeholder}
						className="min-h-[300px] w-full resize-y bg-transparent p-4 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
					/>
				) : (
					<div
						id={id}
						ref={hostRef}
						className="quill-soft-neutral text-neutral-800 dark:text-slate-100"
					/>
				)}

				{/* Readstate Footer Telemetry */}
				<div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 bg-neutral-50/80 px-3.5 py-2 text-[11px] text-neutral-500 dark:border-slate-800 dark:bg-[#0d131d] dark:text-slate-400">
					<div className="flex flex-wrap items-center gap-3">
						<span>
							Mode:{" "}
							<strong className="font-semibold text-neutral-700 dark:text-slate-200">
								{readOnly ? "Read-Only" : "Edit"}
							</strong>
						</span>
						<span>
							Kata:{" "}
							<strong className="font-semibold text-neutral-700 dark:text-slate-200">
								{readState.wordCount}
							</strong>
						</span>
						<span>
							Karakter:{" "}
							<strong className="font-semibold text-neutral-700 dark:text-slate-200">
								{readState.charCount}
							</strong>
						</span>
					</div>

					<span>
						{readState.isEmpty
							? "Belum ada teks terbaca"
							: `Estimasi baca ~${readState.readingTimeMinutes} mnt`}
					</span>
				</div>
			</div>

			{error && (
				<p
					role="alert"
					className="text-xs font-medium text-rose-600 dark:text-rose-400"
				>
					{error}
				</p>
			)}

			<style>{`
        .quill-boxy-wrapper .ql-toolbar.ql-snow {
          border: none;
          border-bottom: 1px solid #e5e5e5;
          background-color: #fafafa;
          padding: 8px 12px;
        }
        .dark .quill-boxy-wrapper .ql-toolbar.ql-snow {
          border-bottom-color: #1e293b;
          background-color: #0d131d;
        }
        .dark .quill-boxy-wrapper .ql-toolbar .ql-stroke {
          stroke: #94a3b8;
        }
        .dark .quill-boxy-wrapper .ql-toolbar .ql-fill {
          fill: #94a3b8;
        }
        .dark .quill-boxy-wrapper .ql-toolbar .ql-picker-label {
          color: #94a3b8;
        }
        .quill-boxy-wrapper .ql-container.ql-snow {
          border: none;
          min-height: 300px;
          font-size: 0.875rem;
          line-height: 1.65;
        }
        .quill-boxy-wrapper .ql-editor {
          min-height: 300px;
          padding: 16px;
        }
        .quill-boxy-wrapper .ql-editor.ql-blank::before {
          color: #a3a3a3;
          font-style: normal;
        }
        .dark .quill-boxy-wrapper .ql-editor.ql-blank::before {
          color: #64748b;
        }
      `}</style>
		</div>
	);
};
