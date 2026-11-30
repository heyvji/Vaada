import { useState } from "react";

import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import CreateAgreement from "./pages/CreateAgreement";
import ReviewAgreement from "./pages/ReviewAgreement";
import AgreementReceipt from "./pages/AgreementReceipt";
import AgreementDetails from "./pages/AgreementDetails";
import AgreementHistory from "./pages/AgreementHistory";
import ConfirmAgreement from "./pages/ConfirmAgreement";
import ModificationReview from "./pages/ModificationReview";

import type { Agreement } from "./types/agreement";
import { saveAgreement } from "./services/agreementService";
import { getStoredToken, signOut } from "./services/authService";
import type { AuthUser } from "./services/authService";

type Screen =
  | "signin"
  | "signup"
  | "home"
  | "dashboard"
  | "create"
  | "review"
  | "receipt"
  | "confirm"
  | "modify"
  | "history"
  | "details";

interface ReceiptData {
  agreementId: string;
  createdAt: string;
  shareUrl?: string;
}

function initialScreen(): Screen {
  const params = new URLSearchParams(window.location.search);
  if (params.get("confirm")) return "confirm";
  if (params.get("modify")) return "modify";

  // If a token exists in localStorage we trust it and go to dashboard.
  // /api/auth/me will be called by Dashboard on mount if needed.
  if (getStoredToken()) return "dashboard";

  // Legacy: onboarding-only users (no token) still land at home
  if (localStorage.getItem("vaada_onboarding")) return "signin";

  return "signin";
}

function App() {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [transcript, setTranscript] = useState("");
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [confirmAgreementId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get("confirm")
  );
  const [modificationAgreementId, setModificationAgreementId] = useState<
    string | null
  >(() => new URLSearchParams(window.location.search).get("modify"));

  // ── Auth handlers ───────────────────────────────────────────

  const handleAuthSuccess = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    setScreen("dashboard");
  };

  const handleSignOut = () => {
    signOut();
    setUser(null);
    setTranscript("");
    setAgreement(null);
    setReceipt(null);
    setScreen("signin");
  };

  // ── Onboarding (kept for direct access) ─────────────────────

  const handleHomeComplete = () => setScreen("dashboard");

  // ── Agreement flow ───────────────────────────────────────────

  const handleTranscript = (text: string) => {
    setTranscript(text);
    setScreen("review");
  };

  const handleAgreementContinue = async (updatedAgreement: Agreement) => {
    try {
      setSaving(true);
      setSaveError("");
      const result = await saveAgreement(updatedAgreement);
      setAgreement(updatedAgreement);
      setReceipt({
        agreementId: result.agreement_id,
        createdAt: result.created_at,
        shareUrl: result.share_url,
      });
      setScreen("receipt");
    } catch (error) {
      console.error("Agreement save failed:", error);
      setSaveError("Unable to save your agreement. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleViewDetails = (agreementId: string) => {
    setDetailsId(agreementId);
    setScreen("details");
  };

  const handleOpenModification = (agreementId: string) => {
    setModificationAgreementId(agreementId);
    setScreen("modify");
  };

  const handleNewAgreement = () => {
    setTranscript("");
    setAgreement(null);
    setReceipt(null);
    setSaveError("");
    setScreen("dashboard");
  };

  // ── Render ───────────────────────────────────────────────────

  switch (screen) {
    case "signin":
      return (
        <SignIn
          onSuccess={handleAuthSuccess}
          onGoSignUp={() => setScreen("signup")}
        />
      );

    case "signup":
      return (
        <SignUp
          onSuccess={handleAuthSuccess}
          onGoSignIn={() => setScreen("signin")}
        />
      );

    case "home":
      return <Home onComplete={handleHomeComplete} />;

    case "dashboard":
      return (
        <Dashboard
          user={user}
          onCreateAgreement={() => setScreen("create")}
          onOpenHistory={() => setScreen("history")}
          onSignOut={handleSignOut}
        />
      );

    case "create":
      return <CreateAgreement onContinue={handleTranscript} />;

    case "review":
      return (
        <>
          <ReviewAgreement
            transcript={transcript}
            onContinue={handleAgreementContinue}
            saving={saving}
          />
          {saving && (
            <div className="app-feedback">Saving your agreement...</div>
          )}
          {saveError && (
            <div className="app-error">
              <p>{saveError}</p>
              <button type="button" onClick={() => setSaveError("")}>
                Dismiss
              </button>
            </div>
          )}
        </>
      );

    case "receipt":
      if (!agreement || !receipt) {
        return (
          <div>
            Something went wrong. Please start again.
            <button onClick={handleNewAgreement}>Start again</button>
          </div>
        );
      }
      return (
        <AgreementReceipt
          agreement={agreement}
          agreementId={receipt.agreementId}
          createdAt={receipt.createdAt}
          shareUrl={receipt.shareUrl}
          status="pending"
          onHome={handleNewAgreement}
          onViewDetails={handleViewDetails}
        />
      );

    case "confirm":
      return confirmAgreementId ? (
        <ConfirmAgreement
          agreementId={confirmAgreementId}
          onDone={handleNewAgreement}
        />
      ) : (
        <Dashboard
          user={user}
          onCreateAgreement={() => setScreen("create")}
          onOpenHistory={() => setScreen("history")}
          onSignOut={handleSignOut}
        />
      );

    case "modify":
      return modificationAgreementId ? (
        <ModificationReview
          agreementId={modificationAgreementId}
          onComplete={(id) => {
            setDetailsId(id);
            setScreen("details");
          }}
        />
      ) : (
        <Dashboard
          user={user}
          onCreateAgreement={() => setScreen("create")}
          onOpenHistory={() => setScreen("history")}
          onSignOut={handleSignOut}
        />
      );

    case "history":
      return (
        <AgreementHistory
          onBack={() => setScreen("dashboard")}
          onOpenAgreement={(id) => {
            setDetailsId(id);
            setScreen("details");
          }}
        />
      );

    case "details":
      return detailsId ? (
        <AgreementDetails
          agreementId={detailsId}
          onBack={() => setScreen("history")}
          onOpenModification={handleOpenModification}
        />
      ) : (
        <div>Agreement not found.</div>
      );

    default:
      return null;
  }
}

export default App;
