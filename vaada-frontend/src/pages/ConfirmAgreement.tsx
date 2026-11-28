
import { useEffect, useState } from "react";
import {
  getAgreementById,
  respondToAgreement,
  requestAgreementModification,
} from "../services/agreementService";

import type {
  StoredAgreement,
  AgreementStatus,
} from "../services/agreementService";

import "./ConfirmAgreement.css";

interface Props {
  agreementId: string;
  onDone?: () => void;
}

function ConfirmAgreement({ agreementId, onDone }: Props) {
  const [record, setRecord] = useState<StoredAgreement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [showModification, setShowModification] = useState(false);
  const [modification, setModification] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAgreement() {
      try {
        setLoading(true);
        setError("");

        const result = await getAgreementById(agreementId);

        if (!active) return;

        if (!result) {
          setError("Agreement not found. Please check the shared link.");
        } else {
          setRecord(result);
        }
      } catch {
        if (active) {
          setError("Unable to load this agreement.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgreement();

    return () => {
      active = false;
    };
  }, [agreementId]);

  const handleResponse = async (
    response: "confirmed" | "declined"
  ) => {
    if (submitting || !record) return;

    const message =
      response === "confirmed"
        ? "Are you sure you want to confirm this agreement?"
        : "Are you sure you want to decline this agreement?";

    if (!window.confirm(message)) return;

    try {
      setSubmitting(true);
      setError("");

      const updated = await respondToAgreement(
        agreementId,
        response
      );

      setRecord(updated);
      setShowModification(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your response."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleModification = async () => {
    if (!modification.trim() || submitting) return;

    try {
      setSubmitting(true);
      setError("");

      const updated = await requestAgreementModification(
        agreementId,
        modification.trim()
      );

      setRecord(updated);
      setModification("");
      setShowModification(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit modification request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="confirm-page">
        <div className="confirm-message">
          <div className="confirm-spinner" />
          <h2>Loading agreement...</h2>
          <p>Please wait while we retrieve the details.</p>
        </div>
      </main>
    );
  }

  if (!record) {
    return (
      <main className="confirm-page">
        <div className="confirm-message">
          <h2>Agreement unavailable</h2>
          <p>{error || "Agreement not found."}</p>
        </div>
      </main>
    );
  }

  const { agreement, status } = record;

  const canRespond =
    status === "pending" ||
    status === "revised_pending_confirmation";

  const statusText: Record<AgreementStatus, string> = {
    pending: "Awaiting your response",
    confirmed: "You confirmed this agreement",
    declined: "You declined this agreement",
    modification_requested: "Modification requested",
    revised_pending_confirmation: "Revised terms awaiting your confirmation",
    modification_rejected: "Modification request rejected",
    completed: "Agreement marked as completed",
    disputed: "Disagreement reported",
  };

  return (
    <main className="confirm-page">
      <header className="confirm-header">
        <span className="confirm-logo">Vaada.</span>
        <span className="confirm-label">AGREEMENT REVIEW</span>
      </header>

      <section className="confirm-content">
        <div className="confirm-intro">
          <span className="confirm-tag">
            SECOND-PARTY REVIEW
          </span>

          <h1>Review this agreement</h1>

          <p>
            Someone has shared an agreement with you.
            Please review all the details before responding.
          </p>
        </div>

        <div className="confirm-id-card">
          <span>AGREEMENT ID</span>
          <strong>{record.agreement_id}</strong>
        </div>

        <div className="confirm-details">
          <div className="confirm-section-heading">
            <h2>Agreement details</h2>
            <span>Review carefully</span>
          </div>

          <div className="confirm-field">
            <label>AGREEMENT TITLE</label>
            <p>{agreement.title}</p>
          </div>

          <div className="confirm-field">
            <label>PERSON INVOLVED</label>
            <p>{agreement.personInvolved}</p>
          </div>

          <div className="confirm-field">
            <label>AGREED WORK</label>
            <p>{agreement.workDescription}</p>
          </div>

          <div className="confirm-two-columns">
            <div className="confirm-field">
              <label>AGREED AMOUNT</label>
              <p className="confirm-amount">
                {agreement.currency === "INR" ? "₹" : `${agreement.currency} `}
                {agreement.price?.toLocaleString("en-IN") ?? "—"}
              </p>
            </div>

            <div className="confirm-field">
              <label>DEADLINE</label>
              <p>{agreement.deadline || "Not specified"}</p>
            </div>
          </div>

          {agreement.conditions?.length > 0 && (
            <div className="confirm-field">
              <label>ADDITIONAL CONDITIONS</label>
              <ul className="confirm-conditions">
                {agreement.conditions.map((condition, index) => (
                  <li key={index}>{condition}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className={`confirm-current-status ${status}`}>
          <span>Current status</span>
          <strong>{statusText[status]}</strong>
        </div>

        {status === "modification_requested" && (
          <div className="confirm-result-card">
            <h3>Your requested changes</h3>
            <p>{record.modification_request}</p>
            <span>
              The other party needs to review your request.
            </span>
          </div>
        )}

        {status === "confirmed" && (
          <div className="confirm-result-card success">
            <h3>Confirmation recorded!</h3>
            <p>
              Your response has been saved.
              Thank you for reviewing the agreement.
            </p>
          </div>
        )}

        {status === "declined" && (
          <div className="confirm-result-card declined">
            <h3>Response recorded</h3>
            <p>You have declined this agreement.</p>
          </div>
        )}

        {status === "revised_pending_confirmation" && (
          <div className="confirm-result-card">
            <h3>Updated agreement</h3>
            <p>
              The other party has revised the terms.
              Please review the updated details above and respond again.
            </p>
          </div>
        )}

        {error && (
          <div className="confirm-error">
            {error}
          </div>
        )}

        {canRespond && (
          <>
            <div className="confirm-actions">
              <button
                type="button"
                className="confirm-accept"
                onClick={() => handleResponse("confirmed")}
                disabled={submitting}
              >
                ✓ Confirm agreement
              </button>

              <button
                type="button"
                className="confirm-decline"
                onClick={() => handleResponse("declined")}
                disabled={submitting}
              >
                ✕ Decline agreement
              </button>

              <button
                type="button"
                className="confirm-modify"
                onClick={() => setShowModification((value) => !value)}
                disabled={submitting}
              >
                ✎ Request modification
              </button>
            </div>

            {showModification && (
              <div className="modification-form">
                <h3>What would you like to change?</h3>

                <p>
                  Explain the changes you would like the other
                  party to review.
                </p>

                <textarea
                  rows={4}
                  value={modification}
                  onChange={(e) => setModification(e.target.value)}
                  placeholder="Example: Please change the deadline from Friday to Saturday."
                />

                <button
                  type="button"
                  className="confirm-submit-modification"
                  onClick={handleModification}
                  disabled={submitting || !modification.trim()}
                >
                  {submitting
                    ? "Submitting..."
                    : "Send modification request"}
                </button>

                <button
                  type="button"
                  className="confirm-cancel-modification"
                  onClick={() => setShowModification(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            )}
          </>
        )}

        {submitting && (
          <p className="confirm-submitting">
            Saving your response...
          </p>
        )}

        <div className="confirm-notice">
          <span>ⓘ</span>
          <p>
            Vaada is a record of mutual understanding, not a legal
            contract. Your response is recorded only when you choose
            an action.
          </p>
        </div>

        {onDone && (
          <div className="confirm-done">
            <button
              type="button"
              className="confirm-home-btn"
              onClick={onDone}
            >
              ← Back to Home
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default ConfirmAgreement;
