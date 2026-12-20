import {
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@global/firebase/config";
import {
  quizKeys,
  quizzes,
  type EditableQuiz,
  type Question,
  type Quiz,
  type QuizInput,
  type QuizKey,
} from "@data/quizzes";
import { getConfig } from "./config";

/** This week's quiz, or `null` if there is none. Contains no answers. */
export const getCurrentQuiz = async (): Promise<Quiz | null> => {
  const { season, week } = await getConfig();
  const snap = await getDocs(
    query(
      quizzes.col(),
      where("season", "==", season),
      where("week", "==", week),
      limit(1)
    )
  );
  const first = snap.docs[0];
  return first ? { id: first.id, ...first.data() } : null;
};

const toEditable = (
  id: string,
  week: number,
  questions: Question[],
  key: QuizKey | undefined
): EditableQuiz => ({
  id,
  week,
  questions: questions.map((q) => ({
    ...q,
    options: key?.options[q.questionId] ?? [],
  })),
});

/** Admin only: the active season's quizzes including the answer keys. */
export const getAllQuizzes = async (): Promise<EditableQuiz[]> => {
  const { season } = await getConfig();
  const snap = await getDocs(
    query(quizzes.col(), where("season", "==", season), orderBy("week", "desc"))
  );
  return Promise.all(
    snap.docs.map(async (d) => {
      const key = await getDoc(quizKeys.ref(d.id));
      const { week, questions } = d.data();
      return toEditable(d.id, week, questions, key.data());
    })
  );
};

/** Splits the form into the public quiz and the admin-only key. */
const split = (input: QuizInput) => {
  if (!Number.isInteger(input.week)) throw new Error("Week is verplicht");

  const key: QuizKey = { options: {} };
  const questions: Question[] = input.questions.map((q) => {
    const options = q.questionType === "multiple-choice" ? q.options : [];
    if (!q.questionText.trim()) throw new Error("Vraagtekst is verplicht");
    if (!(q.points >= 0)) throw new Error("Punten moeten 0 of meer zijn");
    if (options.some((o) => !o.optionText.trim()))
      throw new Error("Optie mag niet leeg zijn");

    key.options[q.questionId] = options;
    return {
      questionId: q.questionId,
      questionText: q.questionText,
      points: q.points,
      questionType: q.questionType,
      options: options.map((o) => ({ optionText: o.optionText })),
      isMoleQuestion: q.isMoleQuestion,
    };
  });

  return { week: input.week, questions, key };
};

export const createQuiz = async (input: QuizInput): Promise<EditableQuiz> => {
  const { week, questions, key } = split(input);
  const { season } = await getConfig();
  const ref = doc(quizzes.col());
  const batch = writeBatch(db);
  batch.set(ref, {
    week,
    season,
    questions,
    createdAt: serverTimestamp() as Timestamp,
    updatedAt: serverTimestamp() as Timestamp,
  });
  batch.set(quizKeys.ref(ref.id), key);
  await batch.commit();
  return toEditable(ref.id, week, questions, key);
};

export const updateQuiz = async (
  id: string,
  input: QuizInput
): Promise<EditableQuiz> => {
  const { week, questions, key } = split(input);
  const batch = writeBatch(db);
  batch.update(quizzes.ref(id), {
    week,
    questions,
    updatedAt: serverTimestamp() as Timestamp,
  });
  batch.set(quizKeys.ref(id), key);
  await batch.commit();
  return toEditable(id, week, questions, key);
};

export const deleteQuiz = async (id: string): Promise<void> => {
  const batch = writeBatch(db);
  batch.delete(quizzes.ref(id));
  batch.delete(quizKeys.ref(id));
  await batch.commit();
};
