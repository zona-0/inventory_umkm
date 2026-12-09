"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "../../lib/api";
import AuthHero from "../../components/AuthHero.jsx";
import Icon from "../../components/Icons.jsx";
import { Modal } from "../../components/ui.jsx";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    username: "",
    role: "",
    password: "",
    confirm: "",
  });
  const [roleError, setRoleError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registeredUser, setRegisteredUser] = useState(null);

  const set = (key) => (e) => {
    if (key === "role") setRoleError(false);
    setForm({ ...form, [key]: e.target.value });
  };

  const confirmStarted = form.confirm.length > 0;
  const passwordsMatch = confirmStarted && form.password === form.confirm;
  const passwordsMismatch = confirmStarted && form.password !== form.confirm;

  async function submit(e) {
    e.preventDefault();
    setError("");
    setRoleError(false);

    const requiredFields = [
      ["name", "Full Name"],
      ["username", "Username"],
      ["role", "Role"],
      ["password", "Password"],
      ["confirm", "Confirm Password"],
    ];

    const emptyField = requiredFields.find(([key]) => !String(form[key]).trim());
    if (emptyField) {
      if (emptyField[0] === "role") {
        setRoleError(true);
        setError("Please select a role before creating your account.");
      } else {
        setError(`${emptyField[1]} is required.`);
      }
      return;
    }

    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const created = await api("/api/auth/register", {
        method: "POST",
        body: {
          name: form.name.trim(),
          username: form.username.trim(),
          role: form.role,
          password: form.password,
        },
      });
      setRegisteredUser(created);
      setForm({ name: "", username: "", role: "", password: "", confirm: "" });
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
        <form className="auth-form auth-form-compact" onSubmit={submit} noValidate>
          <h1>Create Your Account</h1>
          <p className="sub">Register a business owner or a staff member.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <label className="label" htmlFor="name">Full Name</label>
          <input
            id="name"
            className="input"
            placeholder="Enter your full name"
            value={form.name}
            onChange={set("name")}
            autoComplete="name"
            required
          />

          <label className="label" htmlFor="username">Username</label>
          <input
            id="username"
            className="input"
            placeholder="Choose a username"
            value={form.username}
            onChange={set("username")}
            autoComplete="username"
            required
          />

          <label className="label" htmlFor="role">Role</label>
          <select
            id="role"
            className={`input ${!form.role ? "is-placeholder" : ""} ${roleError ? "is-error" : ""}`}
            value={form.role}
            onChange={set("role")}
            required
          >
            <option value="">Choose Role</option>
            <option value="staff">Staff</option>
            <option value="owner">Business Owner</option>
          </select>

          <label className="label" htmlFor="password">Password</label>
          <div className="pw">
            <input
              id="password"
              className="input"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={form.password}
              onChange={set("password")}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              <Icon name={showPassword ? "eyeoff" : "eye"} size={18} />
            </button>
          </div>

          <label className="label" htmlFor="confirm">Confirm Password</label>
          <div className={`pw ${passwordsMatch ? "is-matched" : passwordsMismatch ? "is-mismatch" : ""}`}>
            <input
              id="confirm"
              className="input"
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm your password"
              value={form.confirm}
              onChange={set("confirm")}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              aria-label={showConfirm ? "Hide password" : "Show password"}
              onClick={() => setShowConfirm(!showConfirm)}
            >
              <Icon name={showConfirm ? "eyeoff" : "eye"} size={18} />
            </button>
          </div>
          {confirmStarted && (
            <div className={`password-match ${passwordsMatch ? "ok" : "bad"}`} aria-live="polite">
              <span className={`match-icon ${passwordsMatch ? "ok" : "bad"}`} aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <circle className="match-ring" cx="10" cy="10" r="8" />
                  {passwordsMatch ? (
                    <path className="match-check" d="M6 10.5l2.5 2.5L14 7.5" />
                  ) : (
                    <path className="match-x" d="M7 7l6 6M13 7l-6 6" />
                  )}
                </svg>
              </span>
              <span>{passwordsMatch ? "Passwords match" : "Passwords do not match"}</span>
            </div>
          )}

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <p className="auth-foot muted">
            Already have an account? <Link href="/login">Sign In.</Link>
          </p>
        </form>
      </main>

      {registeredUser && (
        <Modal onClose={() => setRegisteredUser(null)}>
          <div className="reg-modal" role="dialog" aria-modal="true" aria-labelledby="reg-modal-title">
            <div className="reg-modal-icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5v5l3 2" />
              </svg>
            </div>
            <h3 id="reg-modal-title">Account Pending</h3>
            <p>
              {registeredUser.role === "owner"
                ? `Your Business Owner account (@${registeredUser.username}) has been created. Please wait until your account is verified and approved before signing in.`
                : `Your Staff account (@${registeredUser.username}) has been created. Please wait for the Business Owner to verify and approve your account before signing in.`}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRegisteredUser(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => router.replace("/login")}
              >
                Go to Sign In
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}


