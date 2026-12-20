import {
  deleteDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import {
  scoreId,
  scores,
  type ScoreEntry,
  type UserScore,
} from "@data/scores";
import type { UserType } from "@data/users";
import { getConfig } from "./config";
import { getAllUsers } from "./users";

/** Top 10 of the active season for one user type. */
export const getScoreBoard = async (type: UserType): Promise<ScoreEntry[]> => {
  const { season } = await getConfig();
  const snap = await getDocs(
    query(
      scores.col(),
      where("season", "==", season),
      where("type", "==", type),
      where("role", "==", "REGULAR"),
      orderBy("score", "desc"),
      limit(10)
    )
  );
  return snap.docs.map((d) => {
    const { uid, name, score } = d.data();
    return { id: uid, name, score, type };
  });
};

/** Scores of one season by uid. Admin only. */
export const getSeasonScores = async (
  season: number
): Promise<Map<string, number>> => {
  const snap = await getDocs(
    query(scores.col(), where("season", "==", season))
  );
  return new Map(snap.docs.map((d) => [d.data().uid, d.data().score]));
};

/** Every user with their score in the active season, by name. Admin only. */
export const getUserScores = async (): Promise<UserScore[]> => {
  const { season } = await getConfig();
  const [allUsers, byUid] = await Promise.all([
    getAllUsers(),
    getSeasonScores(season),
  ]);
  return allUsers
    .map(({ id, name, type, role }) => ({
      id,
      name,
      type,
      role,
      score: byUid.get(id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

/** Creates or overwrites a user's score in the active season. Admin only. */
export const setScore = async (
  user: UserScore,
  score: number
): Promise<void> => {
  const { season } = await getConfig();
  const { id: uid, name, type, role } = user;
  await setDoc(scores.ref(scoreId(season, uid)), {
    season,
    uid,
    name,
    type,
    role,
    score,
  });
};

export const deleteScore = async (uid: string): Promise<void> => {
  const { season } = await getConfig();
  await deleteDoc(scores.ref(scoreId(season, uid)));
};
