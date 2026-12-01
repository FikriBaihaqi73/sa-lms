import { AlertCircle, Award, CheckCircle2, FileText, TriangleAlert } from "lucide-react";
import type React from "react";
import type { StudentGradeStats as StudentGradeStatsData } from "../types";
import { formatScore } from "../utils/formatScore";

interface StudentGradeStatsProps { stats?: StudentGradeStatsData; isLoading: boolean; isError: boolean; }

export const StudentGradeStats: React.FC<StudentGradeStatsProps> = ({ stats, isLoading, isError }) => {
  if (isLoading) return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900" />)}</div>;
  if (isError || !stats) return <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-300"><AlertCircle className="size-4" /> Statistik nilai siswa gagal dimuat. Silakan coba lagi.</div>;
  const cards = [
    { label: "TOTAL NILAI", value: stats.total, description: "Seluruh data nilai siswa di institusi ini", icon: FileText, color: "text-blue-600 dark:text-blue-400", box: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" },
    { label: "NILAI LENGKAP", value: stats.complete, description: "Nilai akhir sudah terisi", icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400", box: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" },
    { label: "BELUM LENGKAP", value: stats.incomplete, description: "Nilai akhir belum diisi", icon: TriangleAlert, color: "text-amber-600 dark:text-amber-400", box: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" },
    { label: "RATA-RATA NILAI AKHIR", value: formatScore(stats.averageFinalScore), description: "Rata-rata dari nilai akhir yang terisi", icon: Award, color: "text-purple-600 dark:text-purple-400", box: "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400" },
  ];
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(({ label, value, description, icon: Icon, color, box }) => <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow dark:border-slate-800 dark:bg-slate-900"><div><p className={`text-xs font-medium ${color}`}>{label}</p><p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{value}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p></div><div className={`flex size-11 items-center justify-center rounded-xl ${box}`}><Icon className="size-5" /></div></div>)}</div>;
};
