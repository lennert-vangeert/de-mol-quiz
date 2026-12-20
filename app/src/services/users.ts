import {
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { users, type UserProfile } from "@data/users";

/** Live profile; `null` when the signed-in account has no profile yet. */
export const subscribeProfile = (
  uid: string,
  cb: (profile: UserProfile | null) => void
): Unsubscribe => onSnapshot(users.ref(uid), (snap) => cb(snap.data() ?? null));

/** Creates the profile once. Rules reject overwriting an existing one. */
export const createProfile = async (
  uid: string,
  name: string,
  email: string
): Promise<void> => {
  await setDoc(users.ref(uid), {
    name,
    email,
    type: email.endsWith("@codifly.be") ? "corporate" : "private",
    role: "REGULAR",
    createdAt: serverTimestamp() as Timestamp,
  });
};

/** Admin only. */
export const getAllUsers = async () => {
  const snap = await getDocs(users.col());
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
