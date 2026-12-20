import type { Timestamp } from "firebase/firestore";
import { typedCollection } from "./_shared";

export type QuestionType = "multiple-choice" | "open";

/** A question as players see it: no correct answers. */
export type Question = {
  questionId: string;
  questionText: string;
  points: number;
  questionType: QuestionType;
  options: { optionText: string }[];
  isMoleQuestion: boolean;
};

export type QuizData = {
  week: number;
  season: number;
  questions: Question[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type Quiz = QuizData & { id: string };

export type KeyOption = { optionText: string; isCorrect: string };

/** Admin only: the options including which one is correct, per question id. */
export type QuizKey = { options: Record<string, KeyOption[]> };

/** What the admin form edits: questions and answer key merged. */
export type QuizInput = {
  week: number;
  questions: (Omit<Question, "options"> & { options: KeyOption[] })[];
};

export type EditableQuiz = QuizInput & { id: string };

export const quizzes = typedCollection<QuizData>("quizzes");
export const quizKeys = typedCollection<QuizKey>("quizKeys");
