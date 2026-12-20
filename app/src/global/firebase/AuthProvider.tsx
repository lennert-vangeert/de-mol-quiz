import { useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import useApp from "@global/hooks/useApp";
import { subscribeConfig } from "@services/config";
import { subscribeProfile } from "@services/users";
import type { UserProfile } from "@data/users";
import { auth } from "./config";
import { AuthContext } from "./authContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>();
  const [loading, setLoading] = useState(true);
  const setUserRole = useApp((s) => s.setUserRole);
  const setIsQuizClosed = useApp((s) => s.setIsQuizClosed);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (next) => {
        // The admin claim, not the profile, decides what someone may do.
        const token = await next?.getIdTokenResult();
        setUserRole(
          next ? (token?.claims.admin ? "ADMIN" : "REGULAR") : null
        );
        setUser(next);
        setLoading(false);
      }),
    [setUserRole]
  );

  useEffect(() => {
    setProfile(undefined);
    if (!user) return;
    const stopProfile = subscribeProfile(user.uid, setProfile);
    const stopConfig = subscribeConfig((c) => setIsQuizClosed(c.isClosed));
    return () => {
      stopProfile();
      stopConfig();
    };
  }, [user, setIsQuizClosed]);

  const value = useMemo(
    () => ({ user, profile, loading }),
    [user, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
