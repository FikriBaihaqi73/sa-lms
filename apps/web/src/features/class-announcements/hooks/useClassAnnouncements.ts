import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  deleteClassAnnouncement,
  getClassAnnouncementStats,
  getClassAnnouncements,
  getClassOptions,
  saveClassAnnouncement,
} from "../api/classAnnouncements";
import type { ClassAnnouncementInput, ClassAnnouncementPage } from "../types";

const key = ["class-announcements"] as const;
export function useClassAnnouncements(
  params: Parameters<typeof getClassAnnouncements>[0],
) {
  return useQuery({
    queryKey: [...key, params],
    queryFn: () => getClassAnnouncements(params),
    placeholderData: keepPreviousData,
  });
}
export function useClassAnnouncementStats() {
  return useQuery({
    queryKey: [...key, "stats"],
    queryFn: getClassAnnouncementStats,
  });
}
export function useClassOptions() {
  return useQuery({
    queryKey: ["classes", "announcement-options"],
    queryFn: getClassOptions,
  });
}
export function useSaveClassAnnouncement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      input,
      id,
    }: {
      input: ClassAnnouncementInput;
      id?: string;
    }) => saveClassAnnouncement(input, id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: key });
    },
  });
}
export function useDeleteClassAnnouncement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: deleteClassAnnouncement,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: key, refetchType: "none" });
    },
  });
}

export function useFinishDeletion(
  params: Parameters<typeof getClassAnnouncements>[0],
) {
  const client = useQueryClient();
  return (id: string) => {
    client.setQueryData<ClassAnnouncementPage>([...key, params], (old) => {
      if (!old?.data.some((row) => row.id === id)) return old;
      const totalData = old.meta.totalData - 1;
      return {
        data: old.data.filter((row) => row.id !== id),
        meta: {
          ...old.meta,
          totalData,
          totalPages: Math.ceil(totalData / params.limit),
        },
      };
    });
    void client.invalidateQueries({ queryKey: key });
  };
}
