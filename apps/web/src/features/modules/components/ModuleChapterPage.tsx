import { Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { Download, PencilLine, Save, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, config } from "@/lib/api";
import { useCreateModuleContent, useDeleteModuleContent, useModuleDetail, useUpdateModuleContent } from "../hooks/useModules";
import { moduleContentFormSchema, type ModuleContentFormValues } from "../schemas/moduleSchema";
import type { LearningModule, ModuleContent } from "../types";
import { sanitizeBookContent } from "../utils/sanitizeBookContent";
import { stripHtmlTags } from "../utils/quillReadState";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { QuillEditor } from "./QuillEditor";

interface ModuleChapterPageProps {
	moduleId: string;
	chapterId: string;
	initialEdit?: boolean;
}

const emptyValues: ModuleContentFormValues = {
	moduleId: "",
	title: "",
	contentType: "text",
	content: "",
	fileId: null,
	sortOrder: null,
};

function valuesFor(module: LearningModule, chapter?: ModuleContent): ModuleContentFormValues {
	return chapter ? {
		moduleId: module.id,
		title: chapter.title,
		contentType: chapter.contentType,
		content: chapter.content ?? "",
		fileId: chapter.fileId,
		sortOrder: chapter.sortOrder,
	} : {
		...emptyValues,
		moduleId: module.id,
		sortOrder: Math.max(0, ...(module.moduleContents ?? []).map((item) => item.sortOrder ?? 0)) + 1,
	};
}

function contentTypeLabel(value: string) {
	const known: Record<string, string> = { text: "Teks / artikel", video: "Video", pdf: "PDF", link: "Tautan", document: "Dokumen" };
	return known[value.toLowerCase()] ?? value;
}

function plainUrl(value: string | null | undefined) {
	const text = stripHtmlTags(value).trim();
	try {
		const url = new URL(text);
		return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
	} catch {
		return null;
	}
}

export function ModuleChapterPage({ moduleId, chapterId, initialEdit = false }: ModuleChapterPageProps) {
	const navigate = useNavigate();
	const detailQuery = useModuleDetail(moduleId);
	const createContent = useCreateModuleContent();
	const updateContent = useUpdateModuleContent();
	const deleteContent = useDeleteModuleContent();
	const isNew = chapterId === "new";
	const [form, setForm] = useState<ModuleContentFormValues | null>(null);
	const [saved, setSaved] = useState<ModuleContentFormValues | null>(null);
	const [editing, setEditing] = useState(isNew || initialEdit);
	const [validationError, setValidationError] = useState("");
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [discardEditOpen, setDiscardEditOpen] = useState(false);
	const module = detailQuery.data;
	const chapter = module?.moduleContents?.find((item) => item.id === chapterId);
	const initialValues = module && (isNew || chapter) ? valuesFor(module, chapter) : null;
	const savedValues = saved ?? initialValues;
	const formValues = form ?? savedValues ?? emptyValues;
	const dirty = Boolean(savedValues) && JSON.stringify(formValues) !== JSON.stringify(savedValues);

	const blocker = useBlocker({
		shouldBlockFn: () => dirty,
		withResolver: true,
		enableBeforeUnload: false,
	});

	const updateField = <K extends keyof ModuleContentFormValues>(key: K, value: ModuleContentFormValues[K]) => {
		setForm((current) => ({ ...(current ?? savedValues ?? emptyValues), [key]: value }));
		setValidationError("");
	};
	const goToBook = () => void navigate({ to: "/modules/$moduleId", params: { moduleId } });
	const save = async () => {
		const parsed = moduleContentFormSchema.safeParse({ ...formValues, contentType: formValues.contentType.trim() });
		if (!parsed.success) {
			setValidationError(parsed.error.issues[0]?.message ?? "Periksa kembali isian bab.");
			return;
		}
		try {
			let savedChapter: ModuleContent;
			if (isNew) savedChapter = await createContent.mutateAsync(parsed.data);
			else savedChapter = await updateContent.mutateAsync({ id: chapterId, data: parsed.data });
			setForm(parsed.data);
			setSaved(parsed.data);
			setEditing(false);
			toast.success(isNew ? "Bab berhasil ditambahkan" : "Bab berhasil disimpan");
			if (isNew) void navigate({ to: "/modules/$moduleId/chapters/$chapterId", params: { moduleId, chapterId: savedChapter.id }, search: { edit: false }, replace: true });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Bab gagal disimpan");
		}
	};
	const cancelEdit = () => {
		if (dirty) { setDiscardEditOpen(true); return; }
		if (isNew) { goToBook(); return; }
		setForm(savedValues ?? emptyValues);
		setValidationError("");
		setEditing(false);
	};
	const discardEdit = () => {
		setForm(savedValues ?? emptyValues);
		setValidationError("");
		if (!isNew) setEditing(false);
		setDiscardEditOpen(false);
	};
	const remove = async () => {
		try {
			await deleteContent.mutateAsync(chapterId);
			toast.success("Bab berhasil dihapus");
			goToBook();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Bab gagal dihapus");
		}
	};
	const openFile = async (fileId: string) => {
		const token = localStorage.getItem("access_token") || localStorage.getItem("token");
		try {
			const response = await fetch(`${config.apiUrl}/files/${encodeURIComponent(fileId)}/download`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
			if (!response.ok) throw new ApiError("Berkas bab tidak dapat dibuka.", { status: response.status });
			const blob = await response.blob();
			const objectUrl = URL.createObjectURL(blob);
			const disposition = response.headers.get("content-disposition") ?? "";
			const filename = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i)?.[1] ?? "berkas-bab";
			if (blob.type.includes("pdf") || blob.type.startsWith("image/")) {
				const opened = window.open(objectUrl, "_blank", "noopener,noreferrer");
				if (opened) { window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000); return; }
			}
			const link = document.createElement("a");
			link.href = objectUrl;
			link.download = decodeURIComponent(filename.replace(/^"|"$/g, ""));
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Berkas bab gagal dibuka");
		}
	};

	if (detailQuery.isPending) return <main className="mx-auto max-w-7xl p-4 sm:p-6" role="status">Memuat bab</main>;
	if (detailQuery.isError || !module || (!isNew && !chapter)) {
		const notFound = !detailQuery.isError || (detailQuery.error instanceof ApiError && detailQuery.error.status === 404);
		return <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6"><nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link to="/modules" className="rounded-sm hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Buku</Link><span className="px-2">/</span><Link to="/modules/$moduleId" params={{ moduleId }} className="rounded-sm hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Kembali ke buku</Link></nav><section role="alert" className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900"><h1 className="text-lg font-semibold">{notFound ? "Bab tidak ditemukan" : "Bab gagal dimuat"}</h1><p className="mt-2 text-sm text-slate-500">{notFound ? "Bab ini tidak tersedia di buku ini atau sudah dihapus." : "Periksa koneksi lalu coba muat ulang halaman."}</p></section></main>;
	}
	if (!initialValues) return <main className="mx-auto max-w-7xl p-4 sm:p-6" role="status">Memuat bab</main>;

	const busy = createContent.isPending || updateContent.isPending;
	const contentUrl = plainUrl(formValues.content);
	return <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-3 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:py-8">
		<div className="mx-auto max-w-[800px] space-y-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<nav aria-label="Breadcrumb" className="min-w-0 text-sm text-slate-500"><Link to="/modules" className="rounded-sm hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Buku</Link><span className="px-2">/</span><Link to="/modules/$moduleId" params={{ moduleId }} className="inline-block max-w-36 truncate rounded-sm align-bottom hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:max-w-64">{module.title}</Link>{!isNew && <><span className="px-2">/</span><span>{chapter?.title}</span></>}</nav>
				{editing ? <div className="flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={cancelEdit}><X className="size-4" />Batal</Button><Button type="button" disabled={busy} onClick={() => void save()}><Save className="size-4" />{busy ? "Menyimpan" : "Simpan"}</Button></div> : <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => setEditing(true)}><PencilLine className="size-4" />Edit</Button><Button type="button" variant="outline" onClick={() => setDeleteOpen(true)}><Trash2 className="size-4" />Hapus</Button></div>}
			</div>

			<article className="min-h-[70vh] rounded-sm border border-slate-200 bg-white px-5 py-8 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:px-12 sm:py-12 [overflow-wrap:anywhere] [&_*]:[overflow-wrap:anywhere] [&_pre]:whitespace-pre-wrap">
				<p className="mb-8 border-b border-slate-200 pb-3 text-sm text-slate-500 dark:border-slate-700">{module.title}</p>
				{editing ? <div className="space-y-6">
					<div className="space-y-2"><Label htmlFor="chapter-title">Judul bab</Label><Input id="chapter-title" value={formValues.title} maxLength={255} onChange={(event) => updateField("title", event.target.value)} /></div>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="chapter-type">Tipe konten</Label><Input id="chapter-type" required maxLength={50} value={formValues.contentType} onChange={(event) => updateField("contentType", event.target.value)} placeholder="Contoh: Teks / artikel" /><p className="text-xs text-slate-500">Label bebas, maksimal 50 karakter</p></div><div className="space-y-2"><Label htmlFor="chapter-order">Nomor bab</Label><Input id="chapter-order" type="number" min={1} value={formValues.sortOrder ?? ""} onChange={(event) => updateField("sortOrder", event.target.value === "" ? null : Number(event.target.value))} /></div></div>
					<div className="min-w-0"><QuillEditor id="chapter-body" label="Isi bab" value={formValues.content ?? ""} onChange={(html) => updateField("content", html)} placeholder="Tulis isi bab" /></div>
					{validationError && <p role="alert" className="text-sm text-red-600">{validationError}</p>}
				</div> : <>
					<p className="mb-3 text-sm text-slate-500">Bab {chapter?.sortOrder ?? formValues.sortOrder} · {contentTypeLabel(chapter?.contentType ?? formValues.contentType)}</p>
					<h1 className="mb-8 break-words text-3xl font-semibold tracking-tight sm:text-4xl">{chapter?.title}</h1>
					{chapter?.fileId && <Button type="button" variant="outline" className="mb-6 max-w-full" onClick={() => void openFile(chapter.fileId!)}><Download className="size-4 shrink-0" /><span className="break-all">Buka berkas bab</span></Button>}
					{contentUrl && <p className="mb-6 break-all"><a className="text-blue-700 underline underline-offset-4 dark:text-blue-300" href={contentUrl} target="_blank" rel="noreferrer">Buka tautan</a></p>}
					<div className="prose prose-slate max-w-none break-words [overflow-wrap:anywhere] dark:prose-invert" dangerouslySetInnerHTML={{ __html: sanitizeBookContent(chapter?.content) }} />
				</>}
			</article>
		</div>
		<DeleteConfirmDialog open={deleteOpen} title="Hapus Bab" description={`Hapus bab “${chapter?.title ?? ""}” dari buku ini?`} isDeleting={deleteContent.isPending} onClose={() => setDeleteOpen(false)} onConfirm={remove} />
		<DeleteConfirmDialog open={discardEditOpen || blocker.status === "blocked"} title="Perubahan belum disimpan" description="Perubahan yang dibuat di lembar ini belum disimpan. Lanjutkan mengedit atau buang perubahan?" isDeleting={false} cancelLabel="Lanjut mengedit" confirmLabel="Buang perubahan" confirmingLabel="Buang perubahan" onClose={() => { setDiscardEditOpen(false); blocker.reset?.(); }} onConfirm={() => { if (blocker.status === "blocked") blocker.proceed?.(); else discardEdit(); }} />
	</main>;
}
