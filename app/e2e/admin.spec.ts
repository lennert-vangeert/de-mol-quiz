import { db, expect, loginAs, newSession, submitQuiz, test } from "./fixtures.js";
import type { Page } from "@playwright/test";

type Tab = "Instellingen" | "Scores" | "Deelnemers" | "Quizzen" | "De Mol";

const openAdmin = async (page: Page, tab: Tab) => {
  await loginAs(page, "admin@seed.dev");
  await page.getByRole("link", { name: "Admin" }).click();
  await page.getByRole("tab", { name: tab }).click();
};

const quizzesOfWeek = async (week: number) =>
  (await db.collection("quizzes").where("week", "==", week).get()).docs;

test("a player cannot open the admin page", async ({ page }) => {
  await loginAs(page, "ada@seed.dev");
  await page.goto("/nl/admin");
  await expect(page).toHaveURL(/\/nl\/?$/);
  await expect(page.getByText("Bestaande quizzen")).toBeHidden();
});

test("contestants can be added, renamed and deleted", async ({ page }) => {
  await openAdmin(page, "Deelnemers");
  await page.getByPlaceholder("Naam").fill("Zoe");
  await page.getByRole("button", { name: "Toevoegen", exact: true }).click();
  const row = page.getByRole("row", { name: /Zoe/ });
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: "Bewerken" }).click();
  // While editing, the row has no name text left to match on.
  const editing = page
    .getByRole("row")
    .filter({ has: page.getByRole("button", { name: "Annuleren" }) });
  await editing.getByRole("textbox").fill("Zora");
  await editing.getByRole("button", { name: "Opslaan" }).click();
  const renamed = page.getByRole("row", { name: /Zora/ });
  await expect(renamed).toBeVisible();

  await renamed.getByRole("button", { name: "×" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Verwijderen" })
    .click();
  await expect(renamed).toBeHidden();
});

test("a quiz can be created, edited and deleted", async ({ page }) => {
  await openAdmin(page, "Quizzen");
  await page.getByLabel("Week").filter({ visible: true }).fill("2");
  await page.getByLabel("Vraagtekst").fill("Testvraag");
  await page.getByPlaceholder("Optie 1").fill("ja");
  await page.getByPlaceholder("Optie 2").fill("nee");
  await page.getByTitle("Correct antwoord").nth(1).check();
  await page.getByRole("button", { name: "Aanmaken" }).click();
  const item = page.locator(".mantine-Accordion-item", { hasText: "Week 2" });
  await expect(item).toBeVisible();

  const [created] = await quizzesOfWeek(2);
  expect(JSON.stringify(created.data())).not.toContain("isCorrect");

  await item.getByText("Bewerken").click();
  await expect(page.getByText("Quiz bewerken")).toBeVisible();
  await expect(page.getByPlaceholder("Optie 2")).toHaveValue("nee");
  await expect(page.getByTitle("Correct antwoord").nth(1)).toBeChecked();
  await page.getByLabel("Vraagtekst").fill("Aangepaste vraag");
  await page.getByRole("button", { name: "Opslaan" }).last().click();
  await expect(page.getByText("Nieuwe quiz")).toBeVisible();
  const [edited] = await quizzesOfWeek(2);
  expect(edited.data().questions[0].questionText).toBe("Aangepaste vraag");

  await item.getByText("Verwijderen").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Verwijderen" })
    .click();
  await expect(item).toBeHidden();
  expect((await db.doc(`quizKeys/${created.id}`).get()).exists).toBe(false);
});

test("an empty question is not saved", async ({ page }) => {
  await openAdmin(page, "Quizzen");
  await page.getByLabel("Week").filter({ visible: true }).fill("3");
  await page.getByRole("button", { name: "Aanmaken" }).click();
  await expect(page.getByText("Opslaan mislukt")).toBeVisible();
  expect(await quizzesOfWeek(3)).toHaveLength(0);
});

test("submissions can be viewed", async ({ page, browser }) => {
  const player = await newSession(browser, "ada@seed.dev");
  await submitQuiz(player);

  await openAdmin(page, "Quizzen");
  await page.getByRole("button", { name: /Week 1/ }).click();
  await expect(page.getByText("1 totale inzendingen")).toBeVisible();
  await expect(page.getByText("Score: 1")).toBeVisible();
  await expect(
    page.getByRole("row", { name: /Wie verloor.*Jens.*Correct.*1/ })
  ).toBeVisible();
});

test("config changes are saved", async ({ page }) => {
  await openAdmin(page, "Instellingen");
  await page.getByLabel("Week").filter({ visible: true }).fill("4");
  await page.getByText("Toon winnaar").click();
  await page.getByRole("button", { name: "Opslaan" }).first().click();
  await expect
    .poll(async () => (await db.doc("config/current").get()).data())
    .toEqual({ week: 4, season: 1, showWinner: true, isClosed: false });
});

test("any user's score can be set, edited and deleted", async ({ page }) => {
  await openAdmin(page, "Scores");
  const stored = async (uid: string) =>
    (await db.doc(`scores/1_${uid}`).get()).data()?.score;
  const row = page.getByRole("row", { name: /Grace Hopper.*Opslaan/ });
  const input = page.getByLabel("Score van Grace Hopper", { exact: true });
  const save = row.getByRole("button", { name: "Opslaan" });

  await expect(save).toBeDisabled();
  for (const score of [7, 3]) {
    await input.fill(String(score));
    await save.click();
    await expect.poll(() => stored("user-grace")).toBe(score);
    await expect(save).toBeDisabled();
  }

  await page.getByLabel("Score van Grace Hopper verwijderen").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Verwijderen" })
    .click();
  await expect(input).toHaveValue("");
  expect(await stored("user-grace")).toBeUndefined();

  // Admins are listed too.
  const own = page.getByLabel("Score van Admin", { exact: true });
  await own.fill("2");
  await page
    .getByRole("row", { name: /Admin.*Opslaan/ })
    .getByRole("button", { name: "Opslaan" })
    .click();
  await expect.poll(() => stored("admin")).toBe(2);
});

test("the mole bonus is previewed and applied once", async ({
  page,
  browser,
}) => {
  const player = await newSession(browser, "ada@seed.dev");
  await submitQuiz(player); // guesses Sarah, earns 1 point
  const score = async () =>
    (await db.doc("scores/1_user-ada").get()).data()?.score;

  await openAdmin(page, "De Mol");
  await page.getByRole("textbox").last().click();
  await page.getByRole("option", { name: "Sarah" }).click();
  await page.getByRole("button", { name: "Berekenen" }).click();
  await expect(
    page.getByRole("row", { name: /Ada Lovelace 1 4$/ })
  ).toBeVisible();
  expect(await score()).toBe(1);

  await page.getByRole("button", { name: "Toepassen" }).click();
  await expect(page.getByText("Punten toegekend.")).toBeVisible();
  expect(await score()).toBe(4);

  await page.getByRole("button", { name: "Berekenen" }).click();
  await page.getByRole("button", { name: "Toepassen" }).click();
  await expect(page.getByText("Toepassen mislukt")).toBeVisible();
  expect(await score()).toBe(4);
});
