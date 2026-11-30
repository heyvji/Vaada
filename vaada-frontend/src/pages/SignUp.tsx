
import { useState } from "react";
import { signUp } from "../services/authService";
import type { AuthUser } from "../services/authService";
import "./Auth.css";

type Language = "en" | "kn" | "hi";

const languages = [
  { code: "en" as Language, label: "English" },
  { code: "kn" as Language, label: "Kannada (ಕನ್ನಡ)" },
  { code: "hi" as Language, label: "Hindi (हिन्दी)" },
];

interface Props {
  onSuccess: (user: AuthUser) => void;
  onGoSignIn: () => void;
}

function SignUp({ onSuccess, onGoSignIn }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) return;
    setError("");
    setLoading(true);
    try {
      const result = await signUp(name.trim(), email.trim(), password, language);
      onSuccess(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed.");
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

        <h2>Create account</h2>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="name">Your name</label>
          <input
            id="name"
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoComplete="name"
            required
          />

          <label htmlFor="su-email">Email</label>
          <input
            id="su-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="su-password">Password</label>
          <input
            id="su-password"
            type="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            autoComplete="new-password"
            required
          />

          <label>Language</label>
          <div className="auth-lang-list">
            {languages.map((l) => (
              <button
                key={l.code}
                type="button"
                className={`auth-lang-option ${language === l.code ? "selected" : ""}`}
                onClick={() => setLanguage(l.code)}
              >
                <span>{l.label}</span>
                <span>{language === l.code ? "●" : "○"}</span>
              </button>
            ))}
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading || !name.trim() || !email.trim() || !password}
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <button type="button" className="auth-link" onClick={onGoSignIn}>
            Sign in
          </button>
        </p>
      </div>
    </main>
  );
}

export default SignUp;
