import { getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { scores, type ScoreEntry } from "@data/scores";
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

/** Every regular user, including those without points. Admin only. */
export const getAdminScoreBoard = async (): Promise<ScoreEntry[]> => {
  const { season } = await getConfig();
  const [allUsers, byUid] = await Promise.all([
    getAllUsers(),
    getSeasonScores(season),
  ]);
  return allUsers
    .filter((u) => u.role === "REGULAR")
    .map((u) => ({
      id: u.id,
      name: u.name,
      type: u.type,
      score: byUid.get(u.id) ?? 0,
    }))
    .sort((a, b) => b.score - a.score);
};
