import type { Timestamp } from "firebase/firestore";
import { typedCollection } from "./_shared";

export type UserType = "private" | "corporate";
export type UserRole = "ADMIN" | "REGULAR";

export type UserProfile = {
  name: string;
  email: string;
  type: UserType;
  role: UserRole;
  createdAt: Timestamp;
};

export const users = typedCollection<UserProfile>("users");
