
import type { AuthUser } from "../services/authService";
import "./Dashboard.css";

interface Props {
  user: AuthUser | null;
  onCreateAgreement: () => void;
  onOpenHistory: () => void;
  onSignOut: () => void;
}

function Dashboard({ user, onCreateAgreement, onOpenHistory, onSignOut }: Props) {
  const displayName = user?.name ?? (() => {
    try {
      const saved = localStorage.getItem("vaada_onboarding");
      return saved ? JSON.parse(saved).displayName : null;
    } catch { return null; }
  })();

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <span className="dashboard-brand">Vaada.</span>
        <div className="dashboard-header-right">
          <span className="dashboard-label">YOUR AGREEMENTS</span>
          <button className="dashboard-signout" onClick={onSignOut} type="button">
            Sign out
          </button>
        </div>
      </header>

      <section className="dashboard-welcome">
        <p className="dashboard-eyebrow">WELCOME{displayName ? `, ${displayName.toUpperCase()}` : ""}</p>
        <h1>Every promise deserves clarity.</h1>
        <p>
          Create an agreement, confirm shared understanding,
          and keep a record of what both parties agreed on.
        </p>
      </section>

      <section className="dashboard-actions">
        <button
          className="dashboard-create"
          onClick={onCreateAgreement}
        >
          <span>＋</span>
          <span>
            <strong>Create new agreement</strong>
            <small>Record a new understanding</small>
          </span>
          <span>→</span>
        </button>

        <button
          className="dashboard-history"
          onClick={onOpenHistory}
        >
          <span>▤</span>
          <span>
            <strong>Agreement history</strong>
            <small>View your saved agreements</small>
          </span>
          <span>→</span>
        </button>
      </section>

      <footer className="dashboard-footer">
        A clear record. A shared understanding.
      </footer>
    </main>
  );
}

export default Dashboard;
