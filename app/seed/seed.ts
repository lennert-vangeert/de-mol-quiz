import { FieldValue } from "firebase-admin/firestore";
import { db } from "./firestore.js";
import { ADMIN_USER, seedUser, TEST_USERS } from "./auth.js";
import { CONTESTANTS, QUESTIONS, SEASON, WEEK } from "./fixtures/quiz.js";

const seedQuiz = async (): Promise<void> => {
  await db.doc("config/current").set({
    week: WEEK,
    season: SEASON,
    showWinner: false,
    isClosed: false,
  });
  for (const name of CONTESTANTS) {
    await db
      .doc(`contestants/${name.toLowerCase()}`)
      .set({ name, season: SEASON });
  }

  await db.doc("quizzes/quiz-1").set({
    week: WEEK,
    season: SEASON,
    questions: QUESTIONS.map((q) => ({
      questionId: q.questionId,
      questionText: q.questionText,
      points: q.points,
      questionType: q.questionType,
      options: q.options.map((optionText) => ({ optionText })),
      isMoleQuestion: q.isMoleQuestion,
    })),
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  await db.doc("quizKeys/quiz-1").set({
    options: Object.fromEntries(
      QUESTIONS.map((q) => [
        q.questionId,
        q.options.map((optionText) => ({
          optionText,
          isCorrect: String(optionText === q.correct),
        })),
      ])
    ),
  });
};

export const seedAll = async (bootstrapOnly = false) => {
  const users = bootstrapOnly ? [ADMIN_USER] : [ADMIN_USER, ...TEST_USERS];
  for (const user of users) await seedUser(user);
  if (!bootstrapOnly) await seedQuiz();
  return users;
};
