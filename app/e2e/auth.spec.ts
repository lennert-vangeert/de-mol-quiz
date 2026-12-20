import {
  AUTH_URL,
  auth,
  db,
  expect,
  fillLogin,
  loginAs,
  test,
} from "./fixtures.js";
import type { Page } from "@playwright/test";

const register = async (page: Page, name: string, email: string) => {
  await page.goto("/nl/register");
  await page.getByLabel("Naam").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByPlaceholder("Wachtwoord", { exact: true }).fill("password!");
  await page.getByPlaceholder("Bevestig wachtwoord").fill("password!");
  await page.getByRole("button", { name: "Registreren" }).click();
};

const profileOf = async (email: string) => {
  const { uid } = await auth.getUserByEmail(email);
  return (await db.doc(`users/${uid}`).get()).data();
};

test("a signed-out visitor is sent to login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/nl\/login$/);
  await page.goto("/nl/admin");
  await expect(page).toHaveURL(/\/nl\/login$/);
});

for (const [email, type] of [
  ["new@test.dev", "private"],
  ["new@codifly.be", "corporate"],
]) {
  test(`registering ${email} creates a ${type} player`, async ({ page }) => {
    await register(page, "Nieuwe Speler", email);
    await expect(page.getByText("De Mol Quiz - Week 1")).toBeVisible();
    expect(await profileOf(email)).toMatchObject({
      name: "Nieuwe Speler",
      type,
      role: "REGULAR",
    });
  });
}

test("registering an existing email is refused", async ({ page }) => {
  await register(page, "Dubbel", "ada@seed.dev");
  await expect(
    page.getByText("Er bestaat al een account met dit emailadres")
  ).toBeVisible();
});

test("a wrong password is refused", async ({ page }) => {
  await fillLogin(page, "ada@seed.dev", "wrong-password");
  await expect(page.getByText("Ongeldige email of wachtwoord")).toBeVisible();
  await expect(page).toHaveURL(/\/nl\/login$/);
});

test("the session survives a reload, and logout ends it", async ({ page }) => {
  await loginAs(page, "ada@seed.dev");
  await page.reload();
  await expect(page.getByText("Log uit")).toBeVisible();

  await page.getByText("Log uit").click();
  await expect(page).toHaveURL(/\/nl\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/nl\/login$/);
});

test("switching accounts shows the new account's rights", async ({ page }) => {
  await loginAs(page, "admin@seed.dev");
  await expect(page.getByRole("link", { name: "Admin" })).toBeVisible();
  await page.getByText("Log uit").click();
  await expect(page).toHaveURL(/\/nl\/login$/);
  await loginAs(page, "ada@seed.dev");
  await expect(page.getByRole("link", { name: "Admin" })).toBeHidden();
});

test("a password can be reset", async ({ page }) => {
  await page.goto("/nl/login");
  await page.getByText("Wachtwoord vergeten?").click();
  // The URL changes before the page does, and login has an Email field too.
  await expect(page.getByRole("heading", { name: "Wachtwoord reset" })).toBeVisible();
  await page.getByLabel("Email").fill("ada@seed.dev");
  await page.getByRole("button", { name: "Reset wachtwoord" }).click();
  await expect(page.getByText("Je zou een mail moeten")).toBeVisible();

  // The emulator sends no mail; it lists the links it would have sent.
  const res = await fetch(
    `${AUTH_URL}/emulator/v1/projects/demo-de-mol-quiz/oobCodes`
  );
  const { oobCodes } = (await res.json()) as {
    oobCodes: { email: string; oobLink: string }[];
  };
  const link = oobCodes.find((c) => c.email === "ada@seed.dev")?.oobLink;
  expect(link).toBeDefined();
  expect((await fetch(`${link}&newPassword=brand-new-1!`)).ok).toBe(true);

  await fillLogin(page, "ada@seed.dev", "brand-new-1!");
  await expect(page.getByText("Log uit")).toBeVisible();
});

test("the reset form validates, and Enter submits it", async ({ page }) => {
  await page.goto("/nl/request-reset-password");
  const email = page.getByLabel("Email");
  await page.getByRole("button", { name: "Reset wachtwoord" }).click();
  await expect(page.getByText("Ongeldige email")).toBeVisible();

  await email.fill("ada@seed.dev");
  await email.press("Enter");
  await expect(page.getByText("Je zou een mail moeten")).toBeVisible();
});

test("an account without a profile is asked for a name", async ({ page }) => {
  await auth.createUser({ email: "half@test.dev", password: "password!" });
  await fillLogin(page, "half@test.dev");
  await page.getByLabel("Naam").fill("Halve Speler");
  await page.getByRole("button", { name: "Opslaan" }).click();
  await expect(page.getByText("De Mol Quiz - Week 1")).toBeVisible();
  expect(await profileOf("half@test.dev")).toMatchObject({
    name: "Halve Speler",
    role: "REGULAR",
  });
});
