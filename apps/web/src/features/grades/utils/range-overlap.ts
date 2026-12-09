import type { StandardGrade } from "../types";

export interface ScoreRange {
  minimumScore?: number | null;
  maximumScore?: number | null;
}

export interface OverlappingGradePair {
  first: StandardGrade;
  second: StandardGrade;
}

function hasCompleteRange(range: ScoreRange): range is {
  minimumScore: number;
  maximumScore: number;
} {
  return range.minimumScore != null && range.maximumScore != null;
}

export function findOverlappingGrade(
  grades: StandardGrade[],
  candidate: ScoreRange,
  excludeId?: string,
): StandardGrade | null {
  if (!hasCompleteRange(candidate)) return null;

  return (
    grades.find((grade) => {
      if (grade.id === excludeId || !hasCompleteRange(grade)) return false;
      return (
        grade.minimumScore <= candidate.maximumScore &&
        candidate.minimumScore <= grade.maximumScore
      );
    }) ?? null
  );
}

export function findOverlappingGradePairs(
  grades: StandardGrade[],
): OverlappingGradePair[] {
  const pairs: OverlappingGradePair[] = [];
  for (let index = 0; index < grades.length; index += 1) {
    const first = grades[index];
    if (!hasCompleteRange(first)) continue;
    for (let nextIndex = index + 1; nextIndex < grades.length; nextIndex += 1) {
      const second = grades[nextIndex];
      if (
        hasCompleteRange(second) &&
        first.minimumScore <= second.maximumScore &&
        second.minimumScore <= first.maximumScore
      ) {
        pairs.push({ first, second });
      }
    }
  }
  return pairs;
}

export function formatOverlapMessage(overlapping: StandardGrade): string {
  return `Rentang bertabrakan dengan predikat ${overlapping.grade} (${overlapping.minimumScore}–${overlapping.maximumScore}).`;
}
