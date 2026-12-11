import { Link, useNavigate } from "@tanstack/react-router";
import { MoreHorizontal, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiError } from "@/lib/api";
import { useDeleteModuleContent, useModuleDetail } from "../hooks/useModules";
import type { ModuleContent } from "../types";
import { sanitizeBookContent } from "../utils/sanitizeBookContent";
import { stripHtmlTags } from "../utils/quillReadState";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";

interface ModuleDetailPageProps {
	moduleId: string;
}

function contentTypeLabel(value: string) {
	const known: Record<string, string> = {
		text: "Teks / artikel",
		video: "Video",
		pdf: "PDF",
		link: "Tautan",
		document: "Dokumen",
	};
	return known[value.toLowerCase()] ?? value;
}

function chapterDate(content: ModuleContent) {
	if (!content.createdAt) return "";
	const date = new Date(content.createdAt);
	return Number.isNaN(date.getTime())
		? ""
		: new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

export function ModuleDetailPage({ moduleId }: ModuleDetailPageProps) {
	const navigate = useNavigate();
	const detailQuery = useModuleDetail(moduleId);
	const deleteContent = useDeleteModuleContent();
	const [deleteTarget, setDeleteTarget] = useState<ModuleContent | null>(null);
	const module = detailQuery.data;
	const contents = [...(module?.moduleContents ?? [])].sort(
		(a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER),
	);

	const openChapter = (chapterId: string, edit = false) => void navigate({
		to: "/modules/$moduleId/chapters/$chapterId",
		params: { moduleId, chapterId },
		search: { edit },
	});
	const openNewChapter = () => openChapter("new");
	const confirmDelete = async () => {
		if (!deleteTarget) return;
		try {
			await deleteContent.mutateAsync(deleteTarget.id);
			setDeleteTarget(null);
			toast.success("Bab berhasil dihapus");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Bab gagal dihapus");
		}
	};

	if (detailQuery.isPending) return <main className="mx-auto max-w-7xl p-4 sm:p-6" role="status">Memuat buku</main>;
	if (detailQuery.isError) {
		const notFound = detailQuery.error instanceof ApiError && detailQuery.error.status === 404;
		return <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6"><nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link to="/modules" className="rounded-sm hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Buku</Link><span className="px-2">/</span><span>Detail</span></nav><section role="alert" className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900"><h1 className="text-lg font-semibold">{notFound ? "Buku tidak ditemukan" : "Buku gagal dimuat"}</h1><p className="mt-2 text-sm text-slate-500">{notFound ? "Buku ini tidak tersedia atau sudah dihapus." : "Periksa koneksi lalu coba muat ulang halaman."}</p></section></main>;
	}
	if (!module) return null;

	return <main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
		<div className="mx-auto max-w-7xl space-y-6">
			<nav aria-label="Breadcrumb" className="text-sm text-slate-500"><Link to="/modules" className="rounded-sm hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">Buku</Link><span className="px-2">/</span><span aria-current="page" className="text-slate-700 dark:text-slate-300">{module.title}</span></nav>

			<header className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
				<div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
					<span className="rounded-md border border-slate-300 px-2.5 py-1 text-slate-700 dark:border-slate-700 dark:text-slate-300">{module.class_subject?.subject?.name ?? "Mata pelajaran"} · {module.class_subject?.class?.name ?? "Kelas"}</span>
					<span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">{module.is_published ? "Diterbitkan" : "Draf"}</span>
					{module.is_locked && <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300">Terkunci</span>}
				</div>
				<h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{module.title}</h1>
				{module.description && <div className="prose prose-slate mt-3 max-w-3xl break-words [overflow-wrap:anywhere] dark:prose-invert" dangerouslySetInnerHTML={{ __html: sanitizeBookContent(module.description) }} />}
				<div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800"><p className="text-sm text-slate-500">{contents.length} bab</p><Button type="button" onClick={openNewChapter}><Plus className="size-4" />Tambah Bab</Button></div>
			</header>

			<section aria-labelledby="chapters-heading">
				<div className="mb-4 flex items-baseline justify-between gap-3"><h2 id="chapters-heading" className="text-xl font-semibold">Daftar Bab</h2><span className="text-sm text-slate-500">{contents.length}</span></div>
				<div className="grid grid-cols-[repeat(auto-fill,220px)] gap-5">
					{contents.map((content, index) => {
						const plainContent = stripHtmlTags(content.content);
						const excerpt = plainContent.length > 320 ? `${plainContent.slice(0, 320).trimEnd()}…` : plainContent;
						return <article key={content.id} role="link" tabIndex={0} onClick={() => openChapter(content.id)} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); openChapter(content.id); } }} aria-label={`Buka bab ${content.title}`} className="group flex aspect-[210/297] w-[220px] max-w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-md border border-slate-300 bg-white text-left shadow-sm transition-colors hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-500">
							<div className="min-h-0 flex-1 overflow-hidden px-5 pt-5">
								<div className="mb-4 h-px bg-slate-200 dark:bg-slate-700" />
								<p className="line-clamp-[12] break-words text-[11px] leading-5 text-slate-600 dark:text-slate-300">{excerpt || "Belum ada isi bab."}</p>
							</div>
							<div className="border-t border-slate-200 px-3 py-3 dark:border-slate-700">
								<div className="flex min-w-0 items-start justify-between gap-1.5">
									<div className="min-w-0 flex-1">
										<p className="text-xs text-slate-500">Bab {content.sortOrder ?? index + 1}</p>
										<h3 className="mt-1 truncate font-medium text-slate-900 group-hover:underline dark:text-slate-100">{content.title}</h3>
										<p className="mt-1 truncate text-xs text-slate-500">{contentTypeLabel(content.contentType)}{chapterDate(content) ? ` · ${chapterDate(content)}` : ""}</p>
									</div>
									<DropdownMenu>
										<DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Menu bab ${content.title}`} onClick={(event) => event.stopPropagation()}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
										<DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
											<DropdownMenuItem onSelect={() => openChapter(content.id)}>Buka</DropdownMenuItem>
											<DropdownMenuItem onSelect={() => openChapter(content.id, true)}>Edit</DropdownMenuItem>
											<DropdownMenuItem onSelect={() => setDeleteTarget(content)} className="text-red-600 focus:text-red-600">Hapus</DropdownMenuItem>
										</DropdownMenuContent>
									</DropdownMenu>
								</div>
							</div>
						</article>;
					})}
					<Link to="/modules/$moduleId/chapters/$chapterId" params={{ moduleId, chapterId: "new" }} search={{ edit: false }} aria-label="Tambah bab baru" className="flex aspect-[210/297] w-[220px] max-w-full items-center justify-center rounded-md border border-dashed border-slate-300 bg-transparent text-slate-600 transition-colors hover:border-blue-500 hover:bg-white hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-blue-300">
						<span className="flex flex-col items-center gap-3 text-center"><span className="flex size-10 items-center justify-center rounded-full border border-current"><Plus className="size-5" /></span><span className="font-medium">+ Bab baru</span></span>
					</Link>
				</div>
				{contents.length === 0 && <p className="mt-3 text-sm text-slate-500">Mulai susun buku dengan menambahkan bab pertama.</p>}
			</section>
		</div>
		<DeleteConfirmDialog open={Boolean(deleteTarget)} title="Hapus Bab" description={`Hapus bab “${deleteTarget?.title ?? ""}” dari buku ini?`} isDeleting={deleteContent.isPending} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
	</main>;
}
