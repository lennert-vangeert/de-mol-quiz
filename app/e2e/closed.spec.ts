import { db, expect, loginAs, newSession, test } from "./fixtures.js";

const closedTitle = "De quiz is gesloten";

test("closing the quiz blocks players live, not admins", async ({
  page,
  browser,
}) => {
  await loginAs(page, "ada@seed.dev");
  await expect(page.getByText("De Mol Quiz - Week 1")).toBeVisible();
  const admin = await newSession(browser, "admin@seed.dev");

  await admin.getByRole("link", { name: "Admin" }).click();
  await admin.getByText("Is de mol-quiz gesloten").click();
  await admin.getByRole("button", { name: "Opslaan" }).first().click();

  await expect(page.getByText(closedTitle)).toBeVisible();
  await expect(admin.getByRole("tab", { name: "Instellingen" })).toBeVisible();

  await db.doc("config/current").update({ isClosed: false });
  await expect(page.getByText("De Mol Quiz - Week 1")).toBeVisible();
});

test("a player arriving while closed can log out", async ({ page }) => {
  await db.doc("config/current").update({ isClosed: true });
  await page.goto("/nl/login");
  await page.getByLabel("Email").fill("ada@seed.dev");
  await page.getByLabel("Password").fill("password!");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText(closedTitle)).toBeVisible();
  await page.getByRole("button", { name: "Uitloggen" }).click();
  await expect(page).toHaveURL(/\/nl\/login$/);
});
