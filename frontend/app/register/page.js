"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";
import AuthHero from "../../components/AuthHero";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", username: "", password: "", confirm: "", role: "staff" });
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError("");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    try {
      const { confirm, ...body } = form;
      await api("/api/auth/register", { method: "POST", body });
      router.replace("/login");
    } catch (err) { setError(err.message); }
  }
  return (
    <div className="auth">
      <AuthHero title="Manage Your Business," accent="Smarter." text="Simplify your inventory, track your products, and keep your business running smoothly." />
      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <h1>Create Your Account</h1>
          <p className="sub">Register a business owner or a staff member.</p>
          {error && <div className="alert alert-error">{error}</div>}
          <label className="label" htmlFor="n">Full Name</label>
          <input id="n" className="input" placeholder="Enter your full name" value={form.name} onChange={set("name")} required />
          <label className="label" htmlFor="u">Username</label>
          <input id="u" className="input" placeholder="Choose a username" value={form.username} onChange={set("username")} autoComplete="username" required />
          <label className="label" htmlFor="r">Role</label>
          <select id="r" className="input" value={form.role} onChange={set("role")}>
            <option value="staff">Staff</option>
            <option value="owner">Business Owner</option>
          </select>
          <label className="label" htmlFor="p">Password</label>
          <input id="p" className="input" type="password" placeholder="Create a password" value={form.password} onChange={set("password")} autoComplete="new-password" required />
          <label className="label" htmlFor="c">Confirm Password</label>
          <input id="c" className="input" type="password" placeholder="Confirm your password" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" required />
          <button className="btn btn-primary btn-block">Create Account</button>
          <p className="auth-foot muted">Already have an account? <Link href="/login">Sign In.</Link></p>
        </form>
      </main>
    </div>
  );
}
