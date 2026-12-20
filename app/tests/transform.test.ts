import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { transform, type MongoData } from "../migrate/transform.js";

const data: MongoData = {
  users: [
    {
      _id: "u1",
      email: "Old@Test.dev",
      password: "$2a$10$hash",
      name: "Old",
      role: "ADMIN",
      score: 5,
    },
  ],
  quizzes: [
    {
      _id: "q1",
      week: 1,
      questions: [
        {
          questionId: "a",
          questionText: "?",
          questionType: "multiple-choice",
          options: [{ optionText: "x", isCorrect: "true" }],
        },
      ],
    },
  ],
  answers: [],
  contestants: [{ _id: "c1", name: "Jens" }],
  configs: [],
};

const byPath = (path: string) =>
  transform(data).docs.find((d) => d.path === path)?.data;

describe("transform", () => {
  it("keeps the answers out of the public quiz", () => {
    assert.ok(!JSON.stringify(byPath("quizzes/q1")).includes("isCorrect"));
    assert.ok(JSON.stringify(byPath("quizKeys/q1")).includes("isCorrect"));
  });

  it("moves pre-season data into season 1", () => {
    assert.equal(byPath("scores/1_u1")?.score, 5);
    assert.equal(byPath("quizzes/q1")?.season, 1);
    assert.equal(byPath("contestants/c1")?.season, 1);
    assert.equal(byPath("config/current")?.season, 1);
  });

  it("lowercases emails and marks admins", () => {
    const [user] = transform(data).authUsers;
    assert.equal(user.email, "old@test.dev");
    assert.deepEqual(user.customClaims, { admin: true });
  });

  it("blocks accounts that differ only by case", () => {
    const twin = { ...data.users[0], _id: "u2", email: "old@test.dev" };
    const { blockers } = transform({ ...data, users: [...data.users, twin] });
    assert.equal(blockers.length, 1);
  });
});
