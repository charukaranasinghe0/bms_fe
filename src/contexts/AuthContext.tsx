"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/interfaces/user";

type AuthContextValue = {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const MOCK_USER: User = {
  id: "1",
  name: "John Doe",
  email: "john@bakery.com",
  profilePic: null,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(MOCK_USER);

  const logout = useCallback(() => {
    setUser(null);
    router.push("/auth");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, setUser, logout }),
    [user, logout]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
