import type { Timestamp } from "firebase/firestore";
import { typedCollection } from "./_shared";

export type ScoredAnswer = {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  pointsAwarded: number;
};

/** Written only by the `submit-answer` function. */
export type AnswerData = {
  quizId: string;
  userId: string;
  userName: string;
  answers: ScoredAnswer[];
  totalScore: number;
  season: number;
  createdAt: Timestamp;
};

export type Answer = Omit<AnswerData, "createdAt"> & {
  id: string;
  createdAt: Date;
};

export const answers = typedCollection<AnswerData>("answers");

/** Marker a player can read to know they already submitted. */
export const submissions = typedCollection<{ quizId: string; userId: string }>(
  "submissions"
);

export const answerId = (quizId: string, uid: string) => `${quizId}_${uid}`;
