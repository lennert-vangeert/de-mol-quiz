import { getDoc, getDocs, orderBy, query, where } from "firebase/firestore";
import { auth } from "@global/firebase/config";
import { answerId, answers, submissions, type Answer } from "@data/answers";
import { getCurrentQuiz } from "./quizzes";

/** Scoring happens server-side, in `api/submit-answer.ts`. */
export const submitAnswer = async (input: {
  quizId: string;
  answers: { questionId: string; userAnswer: string }[];
}): Promise<void> => {
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch("/api/submit-answer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(`Submitting failed with status ${response.status}`);
  }
};

export const hasSubmitted = async (
  quizId: string,
  uid: string
): Promise<boolean> => {
  const snap = await getDoc(submissions.ref(answerId(quizId, uid)));
  return snap.exists();
};

/** Whether this user already answered this week's quiz. */
export const getQuizStatus = async (uid: string) => {
  const quiz = await getCurrentQuiz();
  return {
    quiz,
    isSubmitted: quiz ? await hasSubmitted(quiz.id, uid) : false,
  };
};

/** Admin only: newest first. */
export const getAnswersForQuiz = async (quizId: string): Promise<Answer[]> => {
  const snap = await getDocs(
    query(
      answers.col(),
      where("quizId", "==", quizId),
      orderBy("createdAt", "desc")
    )
  );
  return snap.docs.map((d) => ({
    ...d.data(),
    id: d.id,
    createdAt: d.data().createdAt.toDate(),
  }));
};
