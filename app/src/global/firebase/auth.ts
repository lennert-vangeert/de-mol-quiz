import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from "firebase/auth";
import { createProfile } from "@services/users";
import { auth } from "./config";

export const register = async (
  name: string,
  email: string,
  password: string
): Promise<void> => {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  // Also kept on the auth account, to restore a profile if the write below fails.
  await updateProfile(user, { displayName: name });
  await createProfile(user.uid, name, user.email ?? email);
};

export const signIn = async (
  email: string,
  password: string
): Promise<void> => {
  await signInWithEmailAndPassword(auth, email, password);
};

export const requestPasswordReset = async (email: string): Promise<void> => {
  auth.languageCode = "nl";
  await sendPasswordResetEmail(auth, email);
};

export const signOut = (): Promise<void> => fbSignOut(auth);
