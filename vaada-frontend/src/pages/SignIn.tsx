
import { useState } from "react";
import { signIn } from "../services/authService";
import type { AuthUser } from "../services/authService";
import "./Auth.css";

interface Props {
  onSuccess: (user: AuthUser) => void;
  onGoSignUp: () => void;
}

function SignIn({ onSuccess, onGoSignUp }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError("");
    setLoading(true);
    try {
      const result = await signIn(email.trim(), password);
      onSuccess(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo">V</div>
          <h1>Vaada</h1>
          <p>Your word matters. Vaada remembers.</p>
        </div>

        <h2>Sign in</h2>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading || !email.trim() || !password}
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?{" "}
          <button type="button" className="auth-link" onClick={onGoSignUp}>
            Sign up
          </button>
        </p>

        <div className="auth-sample-hint">
          <strong>Sample accounts</strong> (password: <code>password123</code>)<br />
          ravi@example.com · priya@example.com · arjun@example.com · meena@example.com
        </div>
      </div>
    </main>
  );
}

export default SignIn;
