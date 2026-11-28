import { useState } from "react";

import Home from "./pages/Home";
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

type Screen =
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

function App() {
  const [screen, setScreen] = useState<Screen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("confirm")) return "confirm";
    if (params.get("modify")) return "modify";
    return localStorage.getItem("vaada_onboarding") ? "create" : "home";
  });

  const [transcript, setTranscript] = useState("");
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [confirmAgreementId] = useState<string | null>(() => {
    return new URLSearchParams(window.location.search).get("confirm");
  });
  const [modificationAgreementId, setModificationAgreementId] = useState<string | null>(() => {
    return new URLSearchParams(window.location.search).get("modify");
  });

  // Complete onboarding — Home already writes the full JSON; just navigate.
  const handleHomeComplete = () => {
    setScreen("create");
  };

  // Receive voice transcript
  const handleTranscript = (text: string) => {
    setTranscript(text);
    setScreen("review");
  };

  // Save reviewed agreement and open receipt
  const handleAgreementContinue = async (
    updatedAgreement: Agreement
  ) => {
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
      setSaveError(
        "Unable to save your agreement. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Navigate to details screen for a given agreement ID
  const handleViewDetails = (agreementId: string) => {
    setDetailsId(agreementId);
    setScreen("details");
  };
  
  const handleOpenModification = (agreementId: string) => {
    setModificationAgreementId(agreementId);
    setScreen("modify");
  };

  // Start a new agreement
  const handleNewAgreement = () => {
    setTranscript("");
    setAgreement(null);
    setReceipt(null);
    setSaveError("");
    setScreen("create");
  };

  switch (screen) {
    case "home":
      return (
        <Home onComplete={handleHomeComplete} />
      );

    case "dashboard":
      return (
        <Dashboard
          onCreateAgreement={() => setScreen("create")}
          onOpenHistory={() => setScreen("history")}
        />
      );

    case "create":
      return (
        <CreateAgreement
          onContinue={handleTranscript}
        />
      );

    case "review":
      return (
        <>
          <ReviewAgreement
            transcript={transcript}
            onContinue={handleAgreementContinue}
            saving={saving}
          />

          {saving && (
            <div className="app-feedback">
              Saving your agreement...
            </div>
          )}

          {saveError && (
            <div className="app-error">
              <p>{saveError}</p>
              <button
                type="button"
                onClick={() => setSaveError("")}
              >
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
            <button onClick={handleNewAgreement}>
              Start again
            </button>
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
          onCreateAgreement={() => setScreen("create")}
          onOpenHistory={() => setScreen("history")}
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
          onCreateAgreement={() => setScreen("create")}
          onOpenHistory={() => setScreen("history")}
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
