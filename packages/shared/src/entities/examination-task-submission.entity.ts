import type {
  ExaminationTaskSubmissionDetailSelectEntity,
  ExaminationTaskSubmissionListSelectEntity,
} from "#selects/examination-task-submission.select";

export interface ExaminationTaskSubmissionListItem
  extends Omit<
    ExaminationTaskSubmissionListSelectEntity,
    | "autoScore"
    | "manualScore"
    | "totalScore"
    | "maxScore"
    | "percentageScore"
    | "_count"
  > {
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxScore: number;
  percentageScore: number;
  pendingManualCount: number;
}

export interface ExaminationTaskSubmissionAnswerEntity
  extends Omit<
    ExaminationTaskSubmissionDetailSelectEntity["answers"][number],
    "earnedPoints" | "question"
  > {
  earnedPoints: number;
  question: Omit<
    ExaminationTaskSubmissionDetailSelectEntity["answers"][number]["question"],
    "points"
  > & {
    points: number;
  };
}

export interface ExaminationTaskSubmissionDetail
  extends Omit<
    ExaminationTaskSubmissionDetailSelectEntity,
    | "autoScore"
    | "manualScore"
    | "totalScore"
    | "maxScore"
    | "percentageScore"
    | "_count"
    | "answers"
  > {
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxScore: number;
  percentageScore: number;
  pendingManualCount: number;
  answers: ExaminationTaskSubmissionAnswerEntity[];
}
