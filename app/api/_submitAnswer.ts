import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { z } from "zod";
import { scoreAnswers } from "./_scoring.js";

const Id = z.string().min(1).max(128).regex(/^[^/]+$/);

const BodySchema = z.object({
  quizId: Id,
  answers: z
    .array(
      z.object({
        questionId: z.string().max(128),
        userAnswer: z.string().max(500),
      })
    )
    .min(1)
    .max(100),
});

export type Result = { status: number; message: string };

/** Validates, scores and stores one submission in a single transaction. */
export const submitAnswer = async (
  db: Firestore,
  user: { uid: string; isAdmin: boolean },
  body: unknown
): Promise<Result> => {
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return { status: 400, message: "Invalid request" };
  const { quizId, answers: submitted } = parsed.data;

  const id = `${quizId}_${user.uid}`;
  const answerRef = db.doc(`answers/${id}`);
  const submissionRef = db.doc(`submissions/${id}`);

  return db.runTransaction(async (tx) => {
    const [config, quiz, key, profile, submission] = await tx.getAll(
      db.doc("config/current"),
      db.doc(`quizzes/${quizId}`),
      db.doc(`quizKeys/${quizId}`),
      db.doc(`users/${user.uid}`),
      submissionRef
    );
    const { week, season, isClosed } = config.data() ?? {};
    const quizData = quiz.data();
    const profileData = profile.data();

    if (isClosed && !user.isAdmin) {
      return { status: 423, message: "De quiz is gesloten." };
    }
    if (!profileData) return { status: 403, message: "Profile not found" };
    if (!quizData || quizData.week !== week || quizData.season !== season) {
      return { status: 404, message: "Quiz not found" };
    }
    if (submission.exists) {
      return { status: 409, message: "Already submitted" };
    }

    const scored = scoreAnswers(
      quizData.questions,
      key.data()?.options ?? {},
      submitted
    );
    const { name, type, role } = profileData;

    tx.create(answerRef, {
      quizId,
      userId: user.uid,
      userName: name,
      answers: scored.answers,
      totalScore: scored.totalScore,
      season,
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.create(submissionRef, { quizId, userId: user.uid });
    tx.set(
      db.doc(`scores/${season}_${user.uid}`),
      {
        season,
        uid: user.uid,
        name,
        type,
        role,
        score: FieldValue.increment(scored.totalScore),
      },
      { merge: true }
    );
    return { status: 200, message: "Saved" };
  });
};
