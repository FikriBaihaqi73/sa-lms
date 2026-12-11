import { useNavigate } from "@tanstack/react-router";
import { BookOpen, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";
import {
	useClassSubjectOptions,
	useCreateModule,
	useDeleteModule,
	useModuleStats,
	useModules,
	useUpdateModule,
} from "../hooks/useModules";
import type { ModuleFormValues } from "../schemas/moduleSchema";
import type { LearningModule } from "../types";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { ModuleCard } from "./ModuleCard";
import { ModuleDialog } from "./ModuleDialog";
import { ModuleFilterBar } from "./ModuleFilterBar";
import { ModuleStatsCards } from "./ModuleStatsCards";
import { ModulesPageHeader } from "./ModulesPageHeader";

export const ModulesPage: React.FC = () => {
	const navigate = useNavigate();
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearch = useDebounce(searchTerm, 300);
	const [classSubjectId, setClassSubjectId] = useState("");
	const [isPublished, setIsPublished] = useState("");
	const [isLocked, setIsLocked] = useState("");
	const [page, setPage] = useState(1);
	const limit = 10;
	const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
	const [editingModule, setEditingModule] = useState<LearningModule | null>(null);
	const [deleteTarget, setDeleteTarget] = useState<LearningModule | null>(null);

	const filters = {
		search: debouncedSearch.trim() || undefined,
		class_subject_id: classSubjectId || undefined,
		is_published: isPublished || undefined,
		is_locked: isLocked || undefined,
	};
	const modulesQuery = useModules({ page, limit, ...filters });
	const allModulesQuery = useModules({ limit: 1000, ...filters });
	const classSubjectOptionsQuery = useClassSubjectOptions();
	const createModuleMutation = useCreateModule();
	const updateModuleMutation = useUpdateModule();
	const deleteModuleMutation = useDeleteModule();
	const modulesList = modulesQuery.data?.data ?? [];
	const stats = useModuleStats(allModulesQuery.data?.data ?? modulesList);
	const meta = modulesQuery.data?.meta;
	const totalPages = Math.max(meta?.totalPages ?? 1, 1);

	const handleOpenCreateModule = () => void navigate({ to: "/modules/create" });
	const handleOpenEditModule = (module: LearningModule) => {
		setEditingModule(module);
		setIsModuleModalOpen(true);
	};
	const handleSaveModule = async (values: ModuleFormValues) => {
		try {
			if (editingModule) {
				await updateModuleMutation.mutateAsync({ id: editingModule.id, data: values });
				toast.success("Buku berhasil diperbarui");
			} else {
				await createModuleMutation.mutateAsync(values);
				toast.success("Buku berhasil dibuat");
			}
			setIsModuleModalOpen(false);
			setEditingModule(null);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Buku gagal disimpan");
		}
	};
	const togglePublish = async (module: LearningModule) => {
		try {
			await updateModuleMutation.mutateAsync({ id: module.id, data: { is_published: !module.is_published } });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Status terbit gagal diperbarui");
		}
	};
	const toggleLock = async (module: LearningModule) => {
		try {
			await updateModuleMutation.mutateAsync({ id: module.id, data: { is_locked: !module.is_locked } });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Kunci buku gagal diperbarui");
		}
	};
	const confirmDelete = async () => {
		if (!deleteTarget) return;
		try {
			await deleteModuleMutation.mutateAsync(deleteTarget.id);
			setDeleteTarget(null);
			toast.success("Buku berhasil dihapus");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Buku gagal dihapus");
		}
	};
	const resetFilters = () => {
		setSearchTerm("");
		setClassSubjectId("");
		setIsPublished("");
		setIsLocked("");
		setPage(1);
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">
			<div className="mx-auto max-w-7xl space-y-6">
				<ModulesPageHeader onAddModule={handleOpenCreateModule} />
				<ModuleStatsCards stats={stats} isLoading={modulesQuery.isPending || allModulesQuery.isPending} />
				<ModuleFilterBar search={searchTerm} classSubjectId={classSubjectId} isPublished={isPublished} isLocked={isLocked} classSubjectOptions={classSubjectOptionsQuery.data ?? []}
					onSearchChange={(value) => { setSearchTerm(value); setPage(1); }}
					onClassSubjectChange={(value) => { setClassSubjectId(value); setPage(1); }}
					onPublishedChange={(value) => { setIsPublished(value); setPage(1); }}
					onLockedChange={(value) => { setIsLocked(value); setPage(1); }} onReset={resetFilters} />

				{modulesQuery.isPending ? (
					<div role="status" className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">Memuat daftar buku</div>
				) : modulesQuery.isError ? (
					<div role="alert" className="rounded-xl border border-red-200 bg-white p-10 text-center text-sm text-red-700 dark:border-red-900 dark:bg-slate-900">Daftar buku gagal dimuat. Coba muat ulang halaman.</div>
				) : modulesList.length === 0 ? (
					<div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
						<BookOpen className="size-8 text-slate-500" />
						<h2 className="mt-4 text-base font-semibold">Belum ada buku</h2>
						<p className="mt-1 text-sm text-slate-500">Tambahkan buku untuk mata pelajaran kelas.</p>
						<Button type="button" onClick={handleOpenCreateModule} className="mt-5 gap-2"><Plus className="size-4" />Tambah Buku</Button>
					</div>
				) : (
					<div className="space-y-4">
						<div className="grid gap-3">
							{modulesList.map((module) => <ModuleCard key={module.id} module={module}
								onOpen={(item) => void navigate({ to: "/modules/$moduleId", params: { moduleId: item.id } })}
								onEditModule={handleOpenEditModule} onDeleteModule={setDeleteTarget} onTogglePublish={togglePublish} onToggleLock={toggleLock} />)}
						</div>
						{totalPages > 1 && <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
							<p className="text-sm text-slate-500">Halaman {page} dari {totalPages} · {meta?.totalData ?? modulesList.length} buku</p>
							<div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => Math.max(value - 1, 1))}><ChevronLeft className="size-4" />Sebelumnya</Button><Button type="button" size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(value + 1, totalPages))}>Berikutnya<ChevronRight className="size-4" /></Button></div>
						</div>}
					</div>
				)}
			</div>
			<ModuleDialog open={isModuleModalOpen} module={editingModule} classSubjectOptions={classSubjectOptionsQuery.data ?? []} isSaving={createModuleMutation.isPending || updateModuleMutation.isPending} onClose={() => { setIsModuleModalOpen(false); setEditingModule(null); }} onSave={handleSaveModule} />
			<DeleteConfirmDialog open={Boolean(deleteTarget)} title="Hapus Buku" description={`Hapus buku “${deleteTarget?.title ?? ""}” beserta seluruh babnya?`} isDeleting={deleteModuleMutation.isPending} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
		</main>
	);
};
