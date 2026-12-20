import { typedCollection } from "./_shared";
import type { UserRole, UserType } from "./users";

export type ScoreData = {
  season: number;
  uid: string;
  name: string;
  type: UserType;
  role: UserRole;
  score: number;
};

export type ScoreEntry = {
  id: string;
  name: string;
  score: number;
  type: UserType;
};

/** A user with their score in one season; `null` when they have none yet. */
export type UserScore = {
  id: string;
  name: string;
  type: UserType;
  role: UserRole;
  score: number | null;
};

export const scores = typedCollection<ScoreData>("scores");
export const scoreId = (season: number, uid: string) => `${season}_${uid}`;
