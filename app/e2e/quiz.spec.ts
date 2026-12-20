import {
  AUTH_URL,
  db,
  expect,
  FIRESTORE_URL,
  loginAs,
  SEED_PASSWORD,
  submitQuiz,
  test,
} from "./fixtures.js";

test("a player submits once and stays submitted", async ({ page }) => {
  await loginAs(page, "ada@seed.dev");
  await submitQuiz(page);
  await page.reload();
  await expect(page.getByText("De antwoorden zijn opgeslagen.")).toBeVisible();

  const answer = (await db.doc("answers/quiz-1_user-ada").get()).data();
  expect(answer).toMatchObject({ userName: "Ada Lovelace", totalScore: 1 });
});

test("shows a message when there is no quiz this week", async ({ page }) => {
  await db.doc("config/current").update({ week: 9 });
  await loginAs(page, "ada@seed.dev");
  await expect(
    page.getByText("Er is nog geen quiz beschikbaar voor deze week.")
  ).toBeVisible();
});

test("shows an error when submitting fails", async ({ page }) => {
  await page.route("**/api/submit-answer", (route) =>
    route.fulfill({ status: 500 })
  );
  await loginAs(page, "ada@seed.dev");
  await page.locator('[id="q-mole-opt-0"]').check();
  await page.getByRole("button", { name: "Doorsturen" }).click();
  await expect(page.getByText("Er ging iets fout")).toBeVisible();
});

test("a player cannot get at the correct answers", async ({ page }) => {
  await loginAs(page, "ada@seed.dev");
  const response = page.waitForResponse("**/api/submit-answer");
  await submitQuiz(page);
  // Nothing about correctness or score comes back.
  expect(await (await response).json()).toEqual({ message: "Saved" });

  // Ask the database directly, as someone with dev tools could.
  const signIn = await fetch(
    `${AUTH_URL}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "ada@seed.dev",
        password: SEED_PASSWORD,
        returnSecureToken: true,
      }),
    }
  );
  const { idToken } = (await signIn.json()) as { idToken: string };
  const read = (path: string) =>
    fetch(
      `${FIRESTORE_URL}/v1/projects/demo-de-mol-quiz/databases/(default)/documents/${path}`,
      { headers: { Authorization: `Bearer ${idToken}` } }
    );

  const quiz = await read("quizzes/quiz-1");
  expect(quiz.status).toBe(200);
  expect(await quiz.text()).not.toContain("isCorrect");
  expect((await read("quizKeys/quiz-1")).status).toBe(403);
  expect((await read("answers/quiz-1_user-ada")).status).toBe(403);
});
