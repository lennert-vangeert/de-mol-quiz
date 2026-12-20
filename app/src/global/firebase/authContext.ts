import { createContext } from "react";
import type { User } from "firebase/auth";
import type { UserProfile } from "@data/users";

export type AuthContextValue = {
  /** The current Firebase user, or null when signed out. */
  user: User | null;
  /** `undefined` while loading, `null` when the account has no profile. */
  profile: UserProfile | null | undefined;
  /** True until the first auth state (and role) has resolved. */
  loading: boolean;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
