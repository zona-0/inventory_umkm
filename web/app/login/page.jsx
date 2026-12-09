"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, saveSession } from "../../lib/api";
import AuthHero from "../../components/AuthHero.jsx";
import Icon from "../../components/Icons.jsx";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "", remember: false });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { token, user } = await api("/api/auth/login", {
        method: "POST",
        body: { username: form.username.trim(), password: form.password },
      });
      saveSession(token, user, form.remember);
      try { localStorage.setItem("stokumkm_nav", "full"); } catch {}
      router.replace("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <AuthHero
        title="Manage Your Business,"
        accent="Smarter."
        text="Simplify your inventory, track your products, and keep your business running smoothly."
        logoSrc="/logo.png"
        bgSrc="/bg_login.png"
      />
      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <h1>Welcome Back!</h1>
          <p className="sub">Sign in to continue managing your business.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <label className="label" htmlFor="username">Username</label>
          <input
            id="username"
            className="input"
            placeholder="Enter your username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            autoComplete="username"
            required
          />

          <label className="label" htmlFor="password">Password</label>
          <div className="pw">
            <input
              id="password"
              className="input"
              type={show ? "text" : "password"}
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
            >
              <Icon name={show ? "eyeoff" : "eye"} size={18} />
            </button>
          </div>

          <div className="auth-row">
            <label className="check" htmlFor="remember">
              <input
                id="remember"
                type="checkbox"
                checked={form.remember}
                onChange={(e) => setForm({ ...form, remember: e.target.checked })}
              />
              <span>Remember Me</span>
            </label>
            <Link href="/forgot-password" className="auth-link">
              Forgot Password?
            </Link>
          </div>

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <p className="auth-foot muted">
            Don&apos;t have an account? <Link href="/register">Create an account.</Link>
          </p>
        </form>
      </main>
    </div>
  );
}

