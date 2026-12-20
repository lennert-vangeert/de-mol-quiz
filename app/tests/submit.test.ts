import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { getAuth } from "firebase-admin/auth";
import { POST } from "../api/submit-answer.js";
import { db } from "../seed/firestore.js";

/** Creates a player in the auth emulator and returns a real ID token. */
const signUp = async (uid: string) => {
  const email = `${uid}@test.dev`;
  await getAuth().deleteUser(uid).catch(() => {});
  await getAuth().createUser({ uid, email, password: "password!" });
  const res = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: "password!",
        returnSecureToken: true,
      }),
    }
  );
  const { idToken } = (await res.json()) as { idToken: string };
  await db
    .doc(`users/${uid}`)
    .set({ name: uid, email, type: "private", role: "REGULAR" });
  return idToken;
};

const submit = async (
  token: string | undefined,
  quizId: string,
  answers: { questionId: string; userAnswer: string }[]
) => {
  const res = await POST(
    new Request("http://localhost/api/submit-answer", {
      method: "POST",
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: JSON.stringify({ quizId, answers }),
    })
  );
  return res.status;
};

const right = [{ questionId: "q1", userAnswer: "  jens " }];
const config = { week: 2, season: 1, showWinner: false, isClosed: false };

before(async () => {
  await db.doc("config/current").set(config);
  for (const [id, week] of [["current", 2], ["past", 1]] as const) {
    await db.doc(`quizzes/${id}`).set({
      week,
      season: 1,
      questions: [{ questionId: "q1", points: 2, questionType: "multiple-choice" }],
    });
    await db.doc(`quizKeys/${id}`).set({
      options: {
        q1: [
          { optionText: "Jens", isCorrect: "true" },
          { optionText: "Sarah", isCorrect: "false" },
        ],
      },
    });
  }
});

describe("submit-answer", () => {
  it("scores once, and repeating a question adds nothing", async () => {
    const token = await signUp("scorer");
    await db.doc("answers/current_scorer").delete();
    await db.doc("submissions/current_scorer").delete();
    await db.doc("scores/1_scorer").delete();

    assert.equal(await submit(token, "current", [...right, ...right]), 200);
    assert.equal(await submit(token, "current", right), 409);

    const answer = (await db.doc("answers/current_scorer").get()).data();
    assert.equal(answer?.totalScore, 2);
    assert.equal(answer?.answers.length, 1);
    const score = (await db.doc("scores/1_scorer").get()).data();
    assert.equal(score?.score, 2);
  });

  it("rejects a past quiz, a closed quiz and a missing token", async () => {
    const token = await signUp("late");
    assert.equal(await submit(token, "past", right), 404);
    assert.equal(await submit(undefined, "current", right), 401);
    assert.equal(await submit("nonsense", "current", right), 401);
    assert.equal(await submit(token, "a/b", right), 400);

    await db.doc("config/current").set({ ...config, isClosed: true });
    assert.equal(await submit(token, "current", right), 423);
    await db.doc("config/current").set(config);
  });
});
