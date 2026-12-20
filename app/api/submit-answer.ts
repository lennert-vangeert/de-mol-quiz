import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { submitAnswer } from "./_submitAnswer.js";

const init = () => {
  if (getApps().length) return;
  // Local dev and tests: the emulators need no credentials.
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    initializeApp({
      projectId: process.env.GCLOUD_PROJECT ?? "demo-de-mol-quiz",
    });
    return;
  }
  const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT ?? "");
  initializeApp({
    credential: cert({
      projectId: account.project_id,
      clientEmail: account.client_email,
      privateKey: account.private_key.replace(/\\n/g, "\n"),
    }),
  });
};

const reply = (status: number, message: string) =>
  Response.json({ message }, { status });

export async function POST(request: Request): Promise<Response> {
  try {
    init();
    const token = request.headers.get("authorization")?.split("Bearer ")[1];
    if (!token) return reply(401, "Unauthorized");

    let user;
    try {
      const decoded = await getAuth().verifyIdToken(token);
      user = { uid: decoded.uid, isAdmin: decoded.admin === true };
    } catch {
      return reply(401, "Unauthorized");
    }

    const body = await request.json().catch(() => null);
    const result = await submitAnswer(getFirestore(), user, body);
    return reply(result.status, result.message);
  } catch (error) {
    console.error("submit-answer failed", error);
    return reply(500, "Internal server error");
  }
}
