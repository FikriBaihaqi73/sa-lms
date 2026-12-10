import type {
  ExaminationTaskListSelectEntity,
  ExaminationTaskSelectEntity,
} from "#selects/examination-task.select";

export interface ExaminationTaskFileEntity {
  id: string;
  originalName: string;
  fileName: string;
  filePath: string;
  fileExtension: string | null;
  mimeType: string | null;
  fileSize: number | null;
}

export interface ExaminationTask
  extends Omit<ExaminationTaskSelectEntity, "maximumScore" | "file"> {
  maximumScore: number | null;
  file: ExaminationTaskFileEntity | null;
}

export interface ExaminationTaskListItem
  extends Omit<ExaminationTaskListSelectEntity, "maximumScore" | "file"> {
  maximumScore: number | null;
  file: ExaminationTaskFileEntity | null;
  questionCount: number;
}

export type ExaminationTaskListEntity = ExaminationTaskListItem[];
