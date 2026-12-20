/**
 * Runs the real migration CLI from a throwaway MongoDB into the emulators.
 * The first run downloads a MongoDB binary.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { promisify } from "node:util";
import { MongoClient, ObjectId } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { auth, db } from "../seed/firestore.js";

let server: MongoMemoryServer;
let mongo: MongoClient;
let backupDir: string;
let uri: string;

const admin = new ObjectId();
const player = new ObjectId();
const quiz = new ObjectId();

const migrate = (...flags: string[]) =>
  promisify(execFile)("npx", ["tsx", "migrate/index.ts", ...flags], {
    env: {
      ...process.env,
      MONGO_CONNECTION: uri,
      MIGRATE_BACKUP_DIR: backupDir,
    },
  });

/** Shaped like the documents Mongoose wrote, subdocument ids included. */
const fill = async () => {
  const data = mongo.db();
  const question = {
    _id: new ObjectId(),
    questionId: "a",
    questionText: "?",
    points: 1,
    questionType: "multiple-choice",
    isMoleQuestion: false,
    options: [{ _id: new ObjectId(), optionText: "x", isCorrect: "true" }],
  };
  const base = { password: "$2a$10$abcdefghijklmnopqrstuv", createdAt: new Date() };
  await data.collection("users").insertMany([
    { ...base, _id: admin, email: "Boss@Codifly.be", name: "Boss", role: "ADMIN", type: "corporate", score: 0, scoresBySeason: { "2": 4 } },
    { ...base, _id: player, email: "old@test.dev", name: "Old Timer", role: "REGULAR", type: "private", score: 7 },
  ]);
  await data.collection("quizzes").insertOne({
    _id: quiz, week: 1, season: 2, questions: [question], createdAt: new Date(),
  });
  await data.collection("answers").insertOne({
    quizId: quiz, userId: admin, userName: "Boss", season: 2, totalScore: 1,
    createdAt: new Date(),
    answers: [{ _id: new ObjectId(), questionId: "a", userAnswer: "x", isCorrect: true, pointsAwarded: 1 }],
  });
  await data.collection("contestants").insertOne({ name: "Jens", season: 2 });
  await data.collection("configs").insertOne({ week: 1, season: 2, showWinner: false, isClosed: false });
};

before(async () => {
  server = await MongoMemoryServer.create();
  uri = `${server.getUri()}mol`;
  mongo = await MongoClient.connect(uri);
  backupDir = await mkdtemp(join(tmpdir(), "mol-migrate-"));
  await fill();
});

after(async () => {
  await mongo.close();
  await server.stop();
  await rm(backupDir, { recursive: true, force: true });
});

describe("migration", () => {
  it("writes nothing on a dry run", async () => {
    const { stdout } = await migrate("--dry-run");
    assert.match(stdout, /legacyScores: 1/);
    assert.equal((await db.doc("config/current").get()).exists, false);
  });

  it("imports, can be rerun, and verifies", async () => {
    await migrate();
    await migrate();
    const { stdout } = await migrate("--verify");
    assert.match(stdout, /Verified 2 accounts/);

    const account = await auth.getUser(String(admin));
    assert.equal(account.email, "boss@codifly.be");
    assert.equal(account.customClaims?.admin, true);
    const score = await db.doc(`scores/1_${player}`).get();
    assert.equal(score.data()?.score, 7);
    const answer = await db.doc(`answers/${quiz}_${admin}`).get();
    assert.equal(answer.data()?.totalScore, 1);
    const marker = await db.doc(`submissions/${quiz}_${admin}`).get();
    assert.equal(marker.exists, true);
  });

  it("notices when Firebase differs from the source", async () => {
    await db.doc(`scores/1_${player}`).update({ score: 1 });
    await assert.rejects(migrate("--verify"), /differs in score/);
  });

  it("refuses to import when data would be lost", async () => {
    await mongo.db().collection("users").insertOne({
      email: "OLD@test.dev", password: "x", name: "Twin",
    });
    await assert.rejects(migrate(), /Two accounts with email old@test.dev/);
  });
});
