import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, apiErrorMessage } from "../lib/api";
import { auth } from "../lib/auth";
import { AuthShell } from "./Login";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", { ...form, email: form.email.trim() });
      auth.saveSession(data.token, data.user);
      navigate("/");
    } catch (err) {
      setError(apiErrorMessage(err, "Could not create account. Please try again."));
    } finally {
      setLoading(false);
    }
  }
  return <AuthShell title="Create workspace" subtitle="Start with secure JWT authentication."><form onSubmit={submit} className="space-y-4"><input className="input" placeholder="Name" onChange={e=>setForm({...form,name:e.target.value})}/><input className="input" placeholder="Email" onChange={e=>setForm({...form,email:e.target.value})}/><input className="input" type="password" placeholder="Password" onChange={e=>setForm({...form,password:e.target.value})}/>{error && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger dark:bg-red-950/40">{error}</p>}<button className="btn-primary w-full" disabled={loading}>{loading ? "Creating..." : "Register"}</button><p className="text-center text-sm text-slate-500">Have an account? <Link className="text-primary" to="/login">Login</Link></p></form></AuthShell>;
}
