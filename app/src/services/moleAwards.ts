import {
  getDocs,
  increment,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "@global/firebase/config";
import { answers } from "@data/answers";
import { moleAwards } from "@data/moleAwards";
import { quizzes } from "@data/quizzes";
import { scoreId, scores } from "@data/scores";
import { getConfig } from "./config";
import { getSeasonScores } from "./scores";
import { getAllUsers } from "./users";

const POINTS_AWARDED = 3;

export type MoleResult = {
  user: { id: string; name: string };
  oldScore: number;
  newScore: number;
};

/** Counts, per user, how often they named `mole` on a mole question. */
const calculate = async (mole: string) => {
  const { season } = await getConfig();
  const [allUsers, oldScores, answerSnap, quizSnap] = await Promise.all([
    getAllUsers(),
    getSeasonScores(season),
    getDocs(query(answers.col(), where("season", "==", season))),
    getDocs(query(quizzes.col(), where("season", "==", season))),
  ]);
  if (answerSnap.empty) throw new Error("Geen antwoorden gevonden");

  const moleQuestionByQuiz = new Map(
    quizSnap.docs.map((d) => [
      d.id,
      d.data().questions.find((q) => q.isMoleQuestion)?.questionId,
    ])
  );
  const target = mole.trim().toLowerCase();
  const hits = new Map<string, number>();

  for (const snap of answerSnap.docs) {
    const answer = snap.data();
    const questionId = moleQuestionByQuiz.get(answer.quizId);
    const guess = answer.answers.find((a) => a.questionId === questionId);
    if (guess?.userAnswer.trim().toLowerCase() !== target) continue;
    hits.set(answer.userId, (hits.get(answer.userId) ?? 0) + 1);
  }

  return { season, allUsers, oldScores, hits };
};

/** Preview of the mole bonus; writes nothing. */
export const getMoleCalculation = async (
  mole: string
): Promise<MoleResult[]> => {
  const { allUsers, oldScores, hits } = await calculate(mole);
  return allUsers
    .map((u) => {
      const oldScore = oldScores.get(u.id) ?? 0;
      return {
        user: { id: u.id, name: u.name },
        oldScore,
        newScore: oldScore + (hits.get(u.id) ?? 0) * POINTS_AWARDED,
      };
    })
    .filter((r) => r.oldScore !== 0 && r.newScore !== 0);
};

/** Adds the bonus. Fails if it was already applied this season. */
export const applyMoleBonus = async (mole: string): Promise<void> => {
  const { season, allUsers, hits } = await calculate(mole);
  const batch = writeBatch(db);
  batch.set(moleAwards.ref(String(season)), {
    season,
    mole,
    createdAt: serverTimestamp(),
  });
  for (const user of allUsers) {
    const count = hits.get(user.id);
    if (!count) continue;
    batch.set(
      scores.ref(scoreId(season, user.id)),
      {
        season,
        uid: user.id,
        name: user.name,
        type: user.type,
        role: user.role,
        score: increment(count * POINTS_AWARDED),
      },
      { merge: true }
    );
  }
  await batch.commit();
};
