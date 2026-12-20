import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

let env: RulesTestEnvironment;

const player = () =>
  env.authenticatedContext("p1", { email: "p1@test.dev" }).firestore();
const admin = () =>
  env
    .authenticatedContext("boss", { email: "boss@test.dev", admin: true })
    .firestore();

const profile = (email: string, type = "private", role = "REGULAR") => ({
  name: "Test",
  email,
  type,
  role,
  createdAt: serverTimestamp(),
});

const top = (size: number, type = "private") =>
  query(
    collection(player(), "scores"),
    where("season", "==", 1),
    where("type", "==", type),
    where("role", "==", "REGULAR"),
    orderBy("score", "desc"),
    limit(size)
  );

const thisWeek = () =>
  query(
    collection(player(), "quizzes"),
    where("season", "==", 1),
    where("week", "==", 2),
    limit(1)
  );

const setClosed = (isClosed: boolean) =>
  env.withSecurityRulesDisabled(async (ctx) => {
    await updateDoc(doc(ctx.firestore(), "config/current"), { isClosed });
  });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-de-mol-quiz",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "config/current"), {
      week: 2,
      season: 1,
      showWinner: false,
      isClosed: false,
    });
    await setDoc(doc(db, "users/p1"), profile("p1@test.dev"));
    await setDoc(doc(db, "users/p2"), profile("p2@test.dev"));
    for (const [id, week] of [["old", 1], ["now", 2]] as const) {
      await setDoc(doc(db, `quizzes/${id}`), {
        week,
        season: 1,
        questions: [],
      });
      await setDoc(doc(db, `quizKeys/${id}`), { options: {} });
    }
    await setDoc(doc(db, "answers/now_p2"), { quizId: "now", userId: "p2" });
    await setDoc(doc(db, "submissions/now_p2"), { quizId: "now" });
    await setDoc(doc(db, "scores/1_p2"), {
      season: 1,
      uid: "p2",
      name: "Two",
      type: "private",
      role: "REGULAR",
      score: 4,
    });
  });
});

after(async () => env.cleanup());

describe("players", () => {
  it("read this week's quiz, their profile and the top 10", async () => {
    await assertSucceeds(getDocs(thisWeek()));
    await assertSucceeds(getDoc(doc(player(), "users/p1")));
    await assertSucceeds(getDoc(doc(player(), "submissions/now_p1")));
    await assertSucceeds(getDocs(top(10)));
  });

  it("cannot read keys, other quizzes, answers or users", async () => {
    await assertFails(getDoc(doc(player(), "quizKeys/now")));
    await assertFails(getDoc(doc(player(), "quizzes/old")));
    await assertFails(getDocs(collection(player(), "quizzes")));
    await assertFails(getDoc(doc(player(), "answers/now_p2")));
    await assertFails(getDoc(doc(player(), "submissions/now_p2")));
    await assertFails(getDoc(doc(player(), "users/p2")));
    await assertFails(getDocs(collection(player(), "users")));
  });

  it("cannot list more than 10 scores or another type", async () => {
    await assertFails(getDocs(top(11)));
    await assertFails(getDocs(top(10, "corporate")));
    await assertFails(getDocs(collection(player(), "scores")));
  });

  it("cannot write anything that affects a score", async () => {
    const db = player();
    await assertFails(setDoc(doc(db, "answers/now_p1"), { totalScore: 99 }));
    await assertFails(setDoc(doc(db, "submissions/now_p1"), {}));
    await assertFails(setDoc(doc(db, "scores/1_p1"), { score: 99 }));
    await assertFails(updateDoc(doc(db, "users/p1"), { role: "ADMIN" }));
    await assertFails(updateDoc(doc(db, "config/current"), { week: 1 }));
    await assertFails(setDoc(doc(db, "quizKeys/now"), { options: {} }));
  });

  it("see no quiz or scoreboard while closed", async () => {
    await setClosed(true);
    await assertFails(getDocs(thisWeek()));
    await assertFails(getDocs(top(10)));
    await assertSucceeds(getDoc(doc(player(), "config/current")));
  });
});

describe("registration", () => {
  const create = (email: string, data: object) =>
    setDoc(
      doc(env.authenticatedContext("new", { email }).firestore(), "users/new"),
      data
    );

  it("derives the type from the email", async () => {
    await assertFails(create("a@codifly.be", profile("a@codifly.be")));
    await assertSucceeds(
      create("a@codifly.be", profile("a@codifly.be", "corporate"))
    );
  });

  it("rejects a self-made admin or someone else's email", async () => {
    await assertFails(
      create("a@test.dev", profile("a@test.dev", "private", "ADMIN"))
    );
    await assertFails(create("a@test.dev", profile("b@test.dev")));
  });
});

describe("admin", () => {
  it("manages quizzes, config and scores", async () => {
    await assertSucceeds(getDoc(doc(admin(), "quizKeys/now")));
    await assertSucceeds(getDocs(collection(admin(), "users")));
    await assertSucceeds(
      setDoc(doc(admin(), "config/current"), {
        week: 3,
        season: 1,
        showWinner: true,
        isClosed: true,
      })
    );
  });

  it("can delete a score, players cannot", async () => {
    await assertFails(deleteDoc(doc(player(), "scores/1_p2")));
    await assertSucceeds(deleteDoc(doc(admin(), "scores/1_p2")));
  });

  it("can apply the mole bonus only once", async () => {
    const db = admin();
    const apply = () => {
      const batch = writeBatch(db);
      batch.set(doc(db, "moleAwards/1"), { season: 1, mole: "x" });
      batch.set(doc(db, "scores/1_p2"), { score: 7 }, { merge: true });
      return batch.commit();
    };
    await assertSucceeds(apply());
    await assertFails(apply());
  });
});
