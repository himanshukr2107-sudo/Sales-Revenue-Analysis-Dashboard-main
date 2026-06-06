import { useEffect, useState } from "react";

const TOKEN_KEY = "sales_dashboard_token";
const USER_KEY = "sales_dashboard_user";
export type AuthUser = { id: number; name: string; email: string };

export const auth = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  set token(value: string | null) {
    if (value) {
      localStorage.setItem(TOKEN_KEY, value);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  },
  get user(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) as AuthUser : null;
  },
  set user(value: AuthUser | null) {
    if (value) {
      localStorage.setItem(USER_KEY, JSON.stringify(value));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  },
  get isAuthed() { return Boolean(localStorage.getItem(TOKEN_KEY)); },
  saveSession(token: string, user: AuthUser) {
    this.token = token;
    this.user = user;
    window.dispatchEvent(new Event("auth-change"));
  },
  clear() {
    this.token = null;
    this.user = null;
    window.dispatchEvent(new Event("auth-change"));
  }
};

export function useAuth() {
  const [isAuthed, setIsAuthed] = useState(auth.isAuthed);
  const [user, setUser] = useState<AuthUser | null>(auth.user);

  useEffect(() => {
    const handleAuthChange = () => {
      setIsAuthed(auth.isAuthed);
      setUser(auth.user);
    };
    window.addEventListener("auth-change", handleAuthChange);
    return () => window.removeEventListener("auth-change", handleAuthChange);
  }, []);

  return { isAuthed, user };
}
