import {
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Plus,
  Search,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { sanitizeBookContent } from "@/features/modules/utils/sanitizeBookContent";
import {
  useClassAnnouncementStats,
  useClassAnnouncements,
  useClassOptions,
  useFinishDeletion,
} from "../hooks/useClassAnnouncements";
import type { ClassAnnouncement } from "../types";
import { ClassAnnouncementDeleteDialog } from "./ClassAnnouncementDeleteDialog";
import { ClassAnnouncementDialog } from "./ClassAnnouncementDialog";
import "../class-announcements.css";

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function plainContent(value: string | null) {
  if (!value) return "";
  const safe = sanitizeBookContent(value);
  return (
    new DOMParser()
      .parseFromString(safe, "text/html")
      .body.textContent?.trim() ?? ""
  );
}

export function ClassAnnouncementsPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [editing, setEditing] = useState<ClassAnnouncement | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<ClassAnnouncement | null>(null);
  const [fadeRevision, setFadeRevision] = useState(0);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [initialCardIds, setInitialCardIds] = useState<Set<string> | null>(
    null,
  );
  const capturedInitialCards = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = searchInput.trim();
      if (nextSearch !== search) {
        setFadeRevision((current) => current + 1);
        setInitialCardIds(null);
        setSearch(nextSearch);
        setPage(1);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search]);

  const params = {
    page,
    limit: 6,
    search: search || undefined,
    classId: classId || undefined,
  };
  const list = useClassAnnouncements(params);
  const finishDeletion = useFinishDeletion(params);
  const stats = useClassAnnouncementStats();
  const classes = useClassOptions();
  const rows = list.data?.data ?? [];
  const total = list.data?.meta.totalData ?? 0;
  const displayedPage = list.data?.meta.currentPage ?? page;
  const start = total === 0 ? 0 : (displayedPage - 1) * 6 + 1;
  const end = start + rows.length - 1;
  const hasFilter = Boolean(searchInput || classId);

  useEffect(() => {
    if (!list.data || capturedInitialCards.current) return;
    capturedInitialCards.current = true;
    setInitialCardIds(new Set(list.data.data.map((item) => item.id)));
  }, [list.data]);

  useEffect(() => {
    if (!initialCardIds) return;
    const timer = window.setTimeout(() => setInitialCardIds(null), 800);
    return () => window.clearTimeout(timer);
  }, [initialCardIds]);

  useEffect(() => {
    if (!createdId) return;
    const timer = window.setTimeout(() => setCreatedId(null), 1250);
    return () => window.clearTimeout(timer);
  }, [createdId]);

  const grid = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<Element, DOMRect>());
  // Measure surviving cards before removal and animate their offsets after layout.
  useLayoutEffect(() => {
    const previous = positions.current;
    for (const [card, rect] of previous) {
      if (
        !card.isConnected ||
        !list.data?.data.some((row) => row.id === card.id)
      )
        continue;
      const next = card.getBoundingClientRect();
      const x = rect.left - next.left,
        y = rect.top - next.top;
      if (x || y)
        card.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
          { duration: 220, easing: "ease-out" },
        );
    }
    previous.clear();
  }, [list.data]);

  const closeDelete = async (deleted: boolean) => {
    if (!deleted || !deleting) {
      setDeleting(null);
      return;
    }
    const cards = Array.from(grid.current?.children ?? []);
    const target = cards.find((card) => card.id === deleting.id);
    if (
      target &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
      typeof target.animate === "function"
    ) {
      const exit = target.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "scale(0.96)" },
        ],
        { duration: 220, easing: "ease-out", fill: "forwards" },
      );
      await exit.finished.catch(() => {});
      for (const card of cards)
        if (card !== target)
          positions.current.set(card, card.getBoundingClientRect());
    }
    if (rows.length === 1 && page > 1) setPage(page - 1);
    finishDeletion(deleting.id);
    setDeleting(null);
  };

  const metrics = [
    ["Total Pengumuman", stats.data?.total, "Seluruh arsip pengumuman kelas"],
    [
      "Kelas Terjangkau",
      stats.data?.classesReached,
      "Kelas yang sudah punya pengumuman",
    ],
    ["Minggu Ini", stats.data?.thisWeek, "Dibuat dalam 7 hari terakhir"],
    [
      "Belum Ada Pengumuman",
      stats.data?.classesWithoutAnnouncements,
      "Kelas tanpa pengumuman",
    ],
  ] as const;

  const setClassFilter = (value: string) => {
    setClassId(value);
    setPage(1);
    setInitialCardIds(null);
    setFadeRevision((current) => current + 1);
  };

  const setCurrentPage = (nextPage: number) => {
    setPage(nextPage);
    setInitialCardIds(null);
    setFadeRevision((current) => current + 1);
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setClassFilter("");
  };

  return (
    <main className="mx-auto flex w-full max-w-[1240px] min-w-0 flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
      <header
        className="class-announcement-enter flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ animationDelay: "0ms" }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-[52px] shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Megaphone className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
              Pengumuman Kelas
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Kelola pengumuman untuk siswa di setiap kelas.
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => setAdding(true)}
          className="min-h-11 w-full gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 sm:w-auto"
        >
          <Plus className="size-4" />
          Tambah Pengumuman
        </Button>
      </header>

      <section
        aria-label="Statistik pengumuman kelas"
        className="class-announcement-enter grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 xl:grid-cols-4"
        style={{ animationDelay: "60ms" }}
      >
        {metrics.map(([label, value, help]) => (
          <article
            key={label}
            className="min-w-0 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {label}
            </p>
            {stats.isLoading ? (
              <div className="mt-1.5 h-7 w-12 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            ) : (
              <p className="mt-1 text-xl font-bold leading-6 tracking-tight text-slate-900 dark:text-slate-50">
                {value ?? "—"}
              </p>
            )}
            <p className="mt-1 text-[10px] leading-4 text-slate-500 dark:text-slate-400">
              {help}
            </p>
          </article>
        ))}
      </section>

      {stats.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm dark:border-rose-900/60 dark:bg-slate-900"
        >
          <span className="text-slate-700 dark:text-slate-200">
            Statistik gagal dimuat.
          </span>
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => void stats.refetch()}
          >
            Coba lagi
          </Button>
        </div>
      )}

      <section
        aria-label="Filter pengumuman"
        className="class-announcement-enter grid min-w-0 grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-[minmax(0,1fr)_minmax(180px,240px)]"
        style={{ animationDelay: "120ms" }}
      >
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="min-h-10 border-slate-200 bg-slate-50 pl-9 dark:border-slate-800 dark:bg-slate-950"
            placeholder="Cari judul atau isi pengumuman"
            aria-label="Cari pengumuman"
          />
        </div>
        <Select
          value={classId}
          onChange={(event) => setClassFilter(event.target.value)}
          className="min-h-10 border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
          aria-label="Filter kelas"
        >
          <option value="">Semua Kelas</option>
          {(classes.data ?? []).map((classItem) => (
            <option key={classItem.id} value={classItem.id}>
              {classItem.name}
            </option>
          ))}
        </Select>
      </section>

      {list.isError ? (
        <section className="rounded-2xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900/60 dark:bg-slate-900">
          <p className="font-medium text-slate-800 dark:text-slate-100">
            Pengumuman gagal dimuat.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4 min-h-11"
            onClick={() => void list.refetch()}
          >
            Coba lagi
          </Button>
        </section>
      ) : list.isLoading ? (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {["a", "b", "c", "d", "e", "f"].map((slot) => (
            <div
              key={slot}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </section>
      ) : rows.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Megaphone className="size-5" />
          </span>
          <h2 className="mt-4 font-semibold text-slate-900 dark:text-slate-100">
            {hasFilter
              ? "Pengumuman tidak ditemukan"
              : "Belum ada pengumuman kelas"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {hasFilter
              ? "Coba ubah pencarian atau pilih semua kelas."
              : "Buat pengumuman pertama agar informasi penting terlihat oleh siswa."}
          </p>
          {hasFilter ? (
            <Button
              type="button"
              variant="outline"
              className="mt-4 min-h-11"
              onClick={resetFilters}
            >
              Reset filter
            </Button>
          ) : (
            <Button
              type="button"
              className="mt-4 min-h-11"
              onClick={() => setAdding(true)}
            >
              Buat Pengumuman Pertama
            </Button>
          )}
        </section>
      ) : (
        <div
          ref={grid}
          key={fadeRevision}
          className={`grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 ${fadeRevision > 0 ? "class-announcement-fade" : ""}`}
        >
          {rows.map((item, index) => {
            const isInitialCard = initialCardIds?.has(item.id) ?? false;
            return (
              <article
                id={item.id}
                key={item.id}
                className={`flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 ${createdId === item.id ? "class-announcement-new-card" : ""} ${isInitialCard ? "class-announcement-enter" : ""}`}
                style={
                  isInitialCard
                    ? { animationDelay: `${180 + Math.min(index, 7) * 40}ms` }
                    : undefined
                }
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <span className="max-w-[65%] break-words rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    {item.class.name}
                  </span>
                  <time className="shrink-0 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {dateLabel(item.createdAt)}
                  </time>
                </div>
                <h2 className="mt-3 break-words text-sm font-bold leading-5 text-slate-900 dark:text-slate-100">
                  {item.title}
                </h2>
                <p className="mt-2 min-h-[3.75rem] break-words text-xs leading-5 text-slate-600 dark:text-slate-300 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">
                  {plainContent(item.content) || "Tidak ada isi tambahan."}
                </p>
                <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 min-w-16 rounded-[10px] px-3 text-xs"
                    disabled={list.isPlaceholderData}
                    onClick={() => setEditing(item)}
                  >
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-[10px] border-rose-200 px-3 text-xs text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    disabled={list.isPlaceholderData}
                    onClick={() => setDeleting(item)}
                  >
                    Hapus
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!list.isLoading && !list.isError && rows.length > 0 && (
        <footer className="flex min-w-0 flex-col gap-3 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Menampilkan {start}–{end} dari {total} pengumuman
          </p>
          {(list.data?.meta.totalPages ?? 1) > 1 && (
            <nav
              aria-label="Paginasi"
              className="flex flex-wrap items-center gap-2"
            >
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={page <= 1}
                onClick={() => setCurrentPage(page - 1)}
              >
                <ChevronLeft className="size-4" /> Sebelumnya
              </Button>
              <span className="px-1">
                Halaman {page} dari {list.data?.meta.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={page >= (list.data?.meta.totalPages ?? 1)}
                onClick={() => setCurrentPage(page + 1)}
              >
                Selanjutnya <ChevronRight className="size-4" />
              </Button>
            </nav>
          )}
        </footer>
      )}

      {(adding || editing) && (
        <ClassAnnouncementDialog
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          item={editing}
          classes={classes.data ?? []}
          classesError={classes.isError}
          retryClasses={() => void classes.refetch()}
          onCreated={setCreatedId}
        />
      )}
      {deleting && (
        <ClassAnnouncementDeleteDialog item={deleting} onClose={closeDelete} />
      )}
    </main>
  );
}
