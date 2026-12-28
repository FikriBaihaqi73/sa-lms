import type { ExaminationTaskQuestionEntity } from "#entities/examination-task.entity";
import type { ExaminationTaskQuestionType } from "#generated/client";

export interface ExaminationTaskAnswerInput {
  questionId: string;
  selectedOptionIds?: string[] | undefined;
  textAnswer?: string | null | undefined;
}

export interface ExaminationTaskQuestionGradeResult {
  questionId: string;
  questionType: ExaminationTaskQuestionType;
  points: number;
  earnedPoints: number;
  isCorrect: boolean | null;
  hasAnswerKey: boolean;
  requiresManualGrading: boolean;
}

export interface ExaminationTaskAutoGradeResult {
  earnedPoints: number;
  totalPoints: number;
  percentageScore: number;
  correctCount: number;
  autoGradableCount: number;
  manualGradingCount: number;
  questionResults: ExaminationTaskQuestionGradeResult[];
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Evaluates student answers against question answer keys and accumulates points.
 */
export function gradeExaminationTask(
  questions: ExaminationTaskQuestionEntity[],
  answers: ExaminationTaskAnswerInput[],
): ExaminationTaskAutoGradeResult {
  const answerMap = new Map<string, ExaminationTaskAnswerInput>();
  for (const answer of answers) {
    answerMap.set(answer.questionId, answer);
  }

  let earnedPoints = 0;
  let totalPoints = 0;
  let correctCount = 0;
  let autoGradableCount = 0;
  let manualGradingCount = 0;

  const questionResults: ExaminationTaskQuestionGradeResult[] = questions.map(
    (question) => {
      const questionPoints = Number(question.points ?? 0);
      totalPoints += questionPoints;

      if (
        question.questionType === "short_answer" ||
        question.questionType === "paragraph"
      ) {
        manualGradingCount += 1;
        return {
          questionId: question.id,
          questionType: question.questionType,
          points: questionPoints,
          earnedPoints: 0,
          isCorrect: null,
          hasAnswerKey: false,
          requiresManualGrading: true,
        };
      }

      autoGradableCount += 1;
      const correctIds = question.options
        .filter((option) => option.isCorrect)
        .map((option) => option.id);
      const hasAnswerKey = correctIds.length > 0;
      const studentAnswer = answerMap.get(question.id);
      const selectedIds = Array.from(
        new Set(studentAnswer?.selectedOptionIds ?? []),
      );

      let isCorrect = false;
      if (hasAnswerKey) {
        if (question.questionType === "multiple_choice") {
          isCorrect =
            selectedIds.length === 1 && selectedIds[0] === correctIds[0];
        } else {
          const correctSet = new Set(correctIds);
          isCorrect =
            selectedIds.length === correctSet.size &&
            selectedIds.every((id) => correctSet.has(id));
        }
      }

      const questionEarned = isCorrect ? questionPoints : 0;
      if (isCorrect) {
        correctCount += 1;
        earnedPoints += questionEarned;
      }

      return {
        questionId: question.id,
        questionType: question.questionType,
        points: questionPoints,
        earnedPoints: questionEarned,
        isCorrect,
        hasAnswerKey,
        requiresManualGrading: false,
      };
    },
  );

  const roundedEarned = roundScore(earnedPoints);
  const roundedTotal = roundScore(totalPoints);
  const percentageScore =
    roundedTotal > 0 ? roundScore((roundedEarned / roundedTotal) * 100) : 0;

  return {
    earnedPoints: roundedEarned,
    totalPoints: roundedTotal,
    percentageScore,
    correctCount,
    autoGradableCount,
    manualGradingCount,
    questionResults,
  };
}
