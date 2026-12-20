import { db, expect, loginAs, newSession, submitQuiz, test } from "./fixtures.js";

test("points appear after submitting, per player type", async ({
  page,
  browser,
}) => {
  await loginAs(page, "ada@seed.dev");
  await submitQuiz(page);
  const corporate = await newSession(browser, "alan@codifly.be");
  await submitQuiz(corporate, "Sarah");

  await page.goto("/nl/scoreboard");
  await expect(page.getByRole("row", { name: /Ada Lovelace 1$/ })).toBeVisible();
  await expect(page.getByText("Alan Turing")).toBeHidden();

  await corporate.goto("/nl/scoreboard");
  await expect(
    corporate.getByRole("row", { name: /Alan Turing 0$/ })
  ).toBeVisible();
  await expect(corporate.getByText("Ada Lovelace")).toBeHidden();
});

test("announces the winner when enabled", async ({ page }) => {
  for (const [uid, name, score] of [
    ["user-ada", "Ada Lovelace", 8],
    ["user-grace", "Grace Hopper", 5],
  ] as const) {
    await db.doc(`scores/1_${uid}`).set({
      season: 1,
      uid,
      name,
      type: "private",
      role: "REGULAR",
      score,
    });
  }
  await loginAs(page, "grace@seed.dev");
  await page.goto("/nl/scoreboard");
  await expect(page.getByRole("row", { name: /Grace Hopper 5$/ })).toBeVisible();
  await expect(page.getByText("Proficiat")).toBeHidden();

  await db.doc("config/current").update({ showWinner: true });
  await page.reload();
  await expect(page.getByText("Proficiat Ada Lovelace!")).toBeVisible();
});

test("a tie for first place names everyone", async ({ page }) => {
  for (const [uid, name] of [
    ["user-ada", "Ada Lovelace"],
    ["user-grace", "Grace Hopper"],
  ] as const) {
    await db.doc(`scores/1_${uid}`).set({
      season: 1,
      uid,
      name,
      type: "private",
      role: "REGULAR",
      score: 8,
    });
  }
  await db.doc("config/current").update({ showWinner: true });
  await loginAs(page, "grace@seed.dev");
  await page.goto("/nl/scoreboard");
  await expect(page.getByText(/Proficiat .+ en .+! Jullie/)).toContainText(
    "Ada Lovelace"
  );
  await expect(page.getByText(/Proficiat .+ en .+! Jullie/)).toContainText(
    "Grace Hopper"
  );
});
