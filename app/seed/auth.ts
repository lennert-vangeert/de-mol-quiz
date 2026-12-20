import { FieldValue } from "firebase-admin/firestore";
import { auth, db } from "./firestore.js";

export type SeedUser = {
  uid: string;
  email: string;
  name: string;
  isAdmin?: boolean;
};

export const ADMIN_USER: SeedUser = {
  uid: "admin",
  email: "admin@seed.dev",
  name: "Admin",
  isAdmin: true,
};

export const TEST_USERS: SeedUser[] = [
  { uid: "user-ada", email: "ada@seed.dev", name: "Ada Lovelace" },
  { uid: "user-grace", email: "grace@seed.dev", name: "Grace Hopper" },
  { uid: "user-alan", email: "alan@codifly.be", name: "Alan Turing" },
];

export const SEED_PASSWORD = "password!";

export const seedUser = async (u: SeedUser): Promise<void> => {
  // Delete-then-create keeps re-seeds idempotent against a warm emulator.
  await auth.deleteUser(u.uid).catch(() => {});
  await auth.createUser({
    uid: u.uid,
    email: u.email,
    password: SEED_PASSWORD,
    displayName: u.name,
  });
  if (u.isAdmin) await auth.setCustomUserClaims(u.uid, { admin: true });
  await db.doc(`users/${u.uid}`).set({
    name: u.name,
    email: u.email,
    type: u.email.endsWith("@codifly.be") ? "corporate" : "private",
    role: u.isAdmin ? "ADMIN" : "REGULAR",
    createdAt: FieldValue.serverTimestamp(),
  });
};
