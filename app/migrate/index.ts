/**
 * One-off MongoDB -> Firebase migration.
 *
 *   MONGO_CONNECTION=... npm run migrate -- [--dry-run | --verify] [--prod]
 *
 * Targets the emulators unless --prod is passed, which also needs
 * GOOGLE_APPLICATION_CREDENTIALS pointing at a service account key.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { BSON, MongoClient } from "mongodb";
import { transform, type Doc, type MongoData } from "./transform.js";

const flags = new Set(process.argv.slice(2));
const isProd = flags.has("--prod");

const readMongo = async (): Promise<MongoData> => {
  const uri = process.env.MONGO_CONNECTION;
  if (!uri) throw new Error("MONGO_CONNECTION is not set");
  const client = await MongoClient.connect(uri);
  try {
    const read = (name: string) => client.db().collection(name).find().toArray();
    const [users, quizzes, answers, contestants, configs] = await Promise.all(
      ["users", "quizzes", "answers", "contestants", "configs"].map(read)
    );
    return { users, quizzes, answers, contestants, configs } as never;
  } finally {
    await client.close();
  }
};

/** Contains password hashes: stays local (gitignored) and owner-readable. */
const backup = async (data: MongoData) => {
  const stamp = new Date().toISOString().replaceAll(":", "-");
  const root =
    process.env.MIGRATE_BACKUP_DIR ??
    fileURLToPath(new URL("./backup", import.meta.url));
  const dir = `${root}/${stamp}/`;
  await mkdir(dir, { recursive: true, mode: 0o700 });
  for (const [name, rows] of Object.entries(data)) {
    await writeFile(`${dir}${name}.json`, BSON.EJSON.stringify(rows), {
      mode: 0o600,
    });
  }
  console.log(`Backup written to ${dir}`);
};

const connect = () => {
  if (isProd) {
    delete process.env.FIRESTORE_EMULATOR_HOST;
    delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
    initializeApp({
      credential: applicationDefault(),
      projectId: "de-mol-quiz",
    });
  } else {
    process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
    initializeApp({ projectId: "demo-de-mol-quiz" });
  }
  return { auth: getAuth(), db: getFirestore() };
};

const write = async (
  { auth, db }: ReturnType<typeof connect>,
  authUsers: ReturnType<typeof transform>["authUsers"],
  docs: Doc[]
) => {
  for (let i = 0; i < authUsers.length; i += 1000) {
    // Production overwrites accounts by uid; the emulator refuses to.
    if (!isProd) {
      const uids = authUsers.slice(i, i + 1000).map((u) => u.uid);
      await auth.deleteUsers(uids);
    }
    const result = await auth.importUsers(authUsers.slice(i, i + 1000), {
      hash: { algorithm: "BCRYPT" },
    });
    if (result.failureCount) {
      for (const { index, error } of result.errors) {
        console.error(`${authUsers[i + index].email}: ${error.message}`);
      }
      throw new Error(`${result.failureCount} accounts failed to import`);
    }
  }
  for (let i = 0; i < docs.length; i += 400) {
    const batch = db.batch();
    for (const { path, data } of docs.slice(i, i + 400)) {
      batch.set(db.doc(path), data);
    }
    await batch.commit();
  }
};

/** Compares what is in Firebase with what the source data should produce. */
const verify = async (
  { auth, db }: ReturnType<typeof connect>,
  authUsers: ReturnType<typeof transform>["authUsers"],
  docs: Doc[]
) => {
  const problems: string[] = [];
  const normalize = (value: unknown) =>
    JSON.stringify(value, function (key) {
      const raw = this[key];
      if (raw instanceof Timestamp) return raw.toDate().toISOString();
      if (raw instanceof Date) return raw.toISOString();
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        return Object.fromEntries(Object.entries(raw).sort());
      }
      return raw;
    });

  for (let i = 0; i < docs.length; i += 300) {
    const chunk = docs.slice(i, i + 300);
    const found = await db.getAll(...chunk.map((d) => db.doc(d.path)));
    found.forEach((snap, j) => {
      const { path, data } = chunk[j];
      const actual = snap.data();
      // Fields filled with "now" differ between runs, so compare the rest.
      const wrong = Object.keys(data).filter(
        (key) =>
          !["createdAt", "updatedAt"].includes(key) &&
          normalize(actual?.[key]) !== normalize(data[key])
      );
      if (!actual) problems.push(`Missing ${path}`);
      else if (wrong.length) problems.push(`${path}: differs in ${wrong}`);
    });
  }
  for (const user of authUsers) {
    const record = await auth.getUser(user.uid).catch(() => null);
    if (record?.email !== user.email) {
      problems.push(`Account ${user.uid} missing or has another email`);
    } else if (!!record.customClaims?.admin !== !!user.customClaims) {
      problems.push(`Account ${user.uid}: wrong admin claim`);
    }
  }
  return problems;
};

const main = async () => {
  const data = await readMongo();
  await backup(data);
  const { authUsers, docs, report, blockers } = transform(data);

  console.log(report);
  if (report.documentWrites > 20_000) {
    console.warn("More than the free tier's 20k writes a day.");
  }
  if (blockers.length) {
    throw new Error(`Fix these first:\n${blockers.join("\n")}`);
  }
  if (flags.has("--dry-run")) return;

  const firebase = connect();
  console.log(`Target: ${isProd ? "PRODUCTION (de-mol-quiz)" : "emulators"}`);
  if (!flags.has("--verify")) await write(firebase, authUsers, docs);

  const problems = await verify(firebase, authUsers, docs);
  if (problems.length) {
    throw new Error(`Verification failed:\n${problems.join("\n")}`);
  }
  console.log(
    `Verified ${authUsers.length} accounts and ${docs.length} documents.`
  );
};

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
