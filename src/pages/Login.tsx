import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, apiErrorMessage } from "../lib/api";
import { auth } from "../lib/auth";

export default function Login() {
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email: email.trim(), password });
      auth.saveSession(data.token, data.user);
      navigate("/");
    }
    catch (err) { setError(apiErrorMessage(err, "Invalid credentials. Register a new account or use your demo user.")); }
    finally { setLoading(false); }
  }
  return <AuthShell title="Welcome back" subtitle="Sign in to analyze revenue performance."><form onSubmit={submit} className="space-y-4"><input className="input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email"/><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"/>{error && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger dark:bg-red-950/40">{error}</p>}<button className="btn-primary w-full" disabled={loading}>{loading ? "Logging in..." : "Login"}</button><p className="text-center text-sm text-slate-500">New here? <Link className="text-primary" to="/register">Create account</Link></p></form></AuthShell>;
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return <div className="grid min-h-screen place-items-center bg-slate-950 p-4"><div className="w-full max-w-md rounded-xl border border-white/10 bg-white/95 p-8 shadow-2xl dark:bg-slate-900"><h1 className="text-3xl font-bold">{title}</h1><p className="mb-8 mt-2 text-slate-500">{subtitle}</p>{children}</div></div>;
}
