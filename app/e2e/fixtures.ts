import {
  test as base,
  expect,
  type Browser,
  type Page,
} from "@playwright/test";
import { SEED_PASSWORD } from "../seed/auth.js";
import { auth, db } from "../seed/firestore.js";
import { seedAll } from "../seed/seed.js";

export { auth, db, expect, SEED_PASSWORD };

const PROJECT = "demo-de-mol-quiz";
export const AUTH_URL = "http://127.0.0.1:9099";
export const FIRESTORE_URL = "http://127.0.0.1:8080";

const reset = async () => {
  await fetch(
    `${FIRESTORE_URL}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
    { method: "DELETE" }
  );
  await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT}/accounts`, {
    method: "DELETE",
  });
  await seedAll();
};

/** Every test starts from the seed data and fails on uncaught page errors. */
export const test = base.extend<{ freshData: void; pageErrors: string[] }>({
  freshData: [
    // Playwright requires the destructuring pattern, even when empty.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await reset();
      await use();
    },
    { auto: true },
  ],
  pageErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      context.on("weberror", (e) => errors.push(e.error().message));
      await use(errors);
      expect(errors, "uncaught errors in the page").toEqual([]);
    },
    { auto: true },
  ],
});

export const fillLogin = async (
  page: Page,
  email: string,
  password = SEED_PASSWORD
) => {
  await page.goto("/nl/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
};

export const loginAs = async (page: Page, email: string) => {
  await fillLogin(page, email);
  await expect(page.getByText("Log uit")).toBeVisible();
};

/** A second, independent browser session. */
export const newSession = async (browser: Browser, email: string) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await loginAs(page, email);
  return page;
};

/** Answers both seeded questions; `money` is worth 1 point when "Jens". */
export const submitQuiz = async (page: Page, money = "Jens") => {
  const options = ["Sarah", "Jens", "Fatima", "Lucas"];
  await page.locator('[id="q-mole-opt-0"]').check();
  await page.getByRole("button", { name: "Volgende" }).click();
  await page.locator(`[id="q-money-opt-${options.indexOf(money)}"]`).check();
  await page.getByRole("button", { name: "Doorsturen" }).click();
  await expect(page.getByText("De antwoorden zijn opgeslagen.")).toBeVisible();
};
