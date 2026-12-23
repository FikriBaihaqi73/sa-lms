export interface ClassAnnouncement {
  id: string;
  classId: string;
  title: string;
  content: string | null;
  createdAt: string;
  class: { id: string; name: string };
}

export interface ClassAnnouncementStats {
  total: number;
  classesReached: number;
  thisWeek: number;
  classesWithoutAnnouncements: number;
}

export interface ClassAnnouncementPage {
  data: ClassAnnouncement[];
  meta: { totalData: number; totalPages: number; currentPage: number; perPage: number };
}

export interface ClassAnnouncementInput {
  classId: string;
  title: string;
  content?: string;
}

export interface ClassOption {
  id: string;
  name: string;
}
