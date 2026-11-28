
import { useEffect, useState } from "react";
import type { Agreement } from "../types/agreement";
import {
  getAgreementById,
  markAgreementCompleted,
  raiseAgreementDisagreement,
} from "../services/agreementService";
import type { StoredAgreement } from "../services/agreementService";
import "./AgreementDetails.css";

interface Props {
  agreementId: string;
  onBack?: () => void;
  onOpenModification: (agreementId: string) => void;
}

function AgreementDetails({ agreementId, onBack, onOpenModification }: Props) {
  const [record, setRecord] = useState<StoredAgreement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [disagreement, setDisagreement] = useState("");
  const [showDisagreement, setShowDisagreement] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAgreement() {
      try {
        setLoading(true);
        const result = await getAgreementById(agreementId);

        if (!active) return;

        if (!result) {
          setError("Agreement not found.");
          return;
        }

        setRecord(result);
      } catch {
        if (active) setError("Unable to load agreement.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgreement();

    return () => { active = false; };
  }, [agreementId]);

  const loadAgreement = async () => {
    try {
      setLoading(true);
      const result = await getAgreementById(agreementId);
      if (!result) { setError("Agreement not found."); return; }
      setRecord(result);
    } catch {
      setError("Unable to load agreement.");
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    try {
      setProcessing(true);
      await markAgreementCompleted(agreementId);
      await loadAgreement();
    } catch {
      setError("Unable to mark agreement as completed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDisagreement = async () => {
    if (!disagreement.trim()) {
      setError("Please describe the disagreement.");
      return;
    }

    try {
      setProcessing(true);
      await raiseAgreementDisagreement(
        agreementId,
        disagreement.trim()
      );

      setDisagreement("");
      setShowDisagreement(false);
      await loadAgreement();
    } catch {
      setError("Unable to submit disagreement.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <main className="details-page">Loading agreement...</main>;
  }

  if (!record) {
    return (
      <main className="details-page">
        {error || "Agreement not found."}
      </main>
    );
  }

  const originalAgreement: Agreement =
    record.original_agreement || record.agreement;

  const currentAgreement = record.agreement;

  const formatDate = (date?: string) => {
    if (!date) return "Not recorded";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatPrice = (agreement: Agreement) => {
    if (agreement.price === null) return "Not specified";

    return `${agreement.currency} ${agreement.price.toLocaleString("en-IN")}`;
  };

  const statusLabel = record.status.replaceAll("_", " ");

  return (
    <main className="details-page">
      <header className="details-header">
        <button onClick={onBack} className="back-button">
          ← Back
        </button>

        <span className="vaada-brand">Vaada.</span>
        <span className="details-tag">AGREEMENT RECORD</span>
      </header>

      <section className="details-intro">
        <p className="eyebrow">AGREEMENT DETAILS</p>
        <h1>{currentAgreement.title}</h1>
        <p className="agreement-id">ID: {record.agreement_id}</p>
        <span className="status-pill">{statusLabel}</span>
      </section>

      <section className="details-card">
        <h2>Original terms</h2>
        <p className="section-description">
          The terms first proposed by the creating party.
        </p>

        <AgreementTerms
          agreement={originalAgreement}
          formatPrice={formatPrice}
        />
      </section>

      <section className="details-card">
        <h2>Current agreed terms</h2>
        <p className="section-description">
          The latest version of the agreement.
        </p>

        <AgreementTerms
          agreement={currentAgreement}
          formatPrice={formatPrice}
        />
      </section>

      <section className="details-card">
        <h2>Party confirmations</h2>

        <div className="confirmation-row">
          <span>Original party</span>
          <span>
            {record.created_at
              ? "Agreement created"
              : "Not recorded"}
          </span>
        </div>

        <div className="confirmation-row">
          <span>Second party</span>
          <span>
            {record.status === "confirmed" ||
            record.status === "completed"
              ? `Confirmed · ${formatDate(record.responded_at)}`
              : "Confirmation not recorded"}
          </span>
        </div>
      </section>
    
    {record.status === "modification_requested" && (
        <section className="details-modification-alert">
            <div>
            <span className="details-alert-label">
                ACTION REQUIRED
            </span>

            <h3>Modification requested</h3>

            <p>
                The other party has requested changes to this agreement.
                Review their request before proceeding.
            </p>

            <div className="details-request-text">
                {record.modification_request}
            </div>
            </div>

            <button
            type="button"
            onClick={() => onOpenModification(agreementId)}
            >
            Review requested changes →
            </button>
        </section>
    )}

    <section className="details-card">
    <h2>Timeline</h2>
    <p className="section-description">
        A record of actions taken by both parties.
    </p>

    <div className="timeline">
        {[...(record.events ?? [])]
        .sort(
            (a, b) =>
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime()
        )
        .map((event) => (
            <TimelineItem
            key={event.id}
            title={event.type.replaceAll("_", " ")}
            description={event.description}
            date={event.created_at}
            />
        ))}
    </div>

    {(!record.events || record.events.length === 0) && (
        <p>No timeline events recorded yet.</p>
    )}
    </section>

      {record.status === "confirmed" && (
        <section className="details-actions">
          <h2>Agreement progress</h2>
          <p>
            Both parties have confirmed the current terms.
            Update the record when the agreed work is completed.
          </p>

          <button
            className="complete-button"
            onClick={handleComplete}
            disabled={processing}
          >
            {processing ? "Updating..." : "✓ Mark as completed"}
          </button>
        </section>
      )}

      {record.status !== "completed" && (
        <section className="details-actions disagreement-section">
          <button
            className="disagreement-button"
            onClick={() => setShowDisagreement(!showDisagreement)}
          >
            Raise a disagreement
          </button>

          {showDisagreement && (
            <div className="disagreement-form">
              <label>Describe the issue</label>

              <textarea
                value={disagreement}
                onChange={(event) =>
                  setDisagreement(event.target.value)
                }
                placeholder="Explain what happened..."
                rows={4}
              />

              <button
                onClick={handleDisagreement}
                disabled={processing || !disagreement.trim()}
              >
                Submit disagreement
              </button>
            </div>
          )}
        </section>
      )}

      {error && <p className="details-error">{error}</p>}

      <footer className="details-footer">
        This is a mutual agreement record, not a legal contract.
      </footer>
    </main>
  );
}

function AgreementTerms({
  agreement,
  formatPrice,
}: {
  agreement: Agreement;
  formatPrice: (agreement: Agreement) => string;
}) {
  return (
    <div className="agreement-terms">
      <div>
        <span>Person involved</span>
        <strong>{agreement.personInvolved || "Not specified"}</strong>
      </div>

      <div>
        <span>Work description</span>
        <strong>{agreement.workDescription || "Not specified"}</strong>
      </div>

      <div>
        <span>Price</span>
        <strong>{formatPrice(agreement)}</strong>
      </div>

      <div>
        <span>Deadline</span>
        <strong>{agreement.deadline || "Not specified"}</strong>
      </div>

      <div>
        <span>Conditions</span>
        {agreement.conditions.length ? (
          <ul>
            {agreement.conditions.map((condition, index) => (
              <li key={index}>{condition}</li>
            ))}
          </ul>
        ) : (
          <strong>No additional conditions</strong>
        )}
      </div>
    </div>
  );
}

function TimelineItem({
  title,
  date,
  description,
}: {
  title: string;
  date?: string;
  description?: string;
}) {
  return (
    <div className="timeline-item">
      <span className="timeline-dot" />
      <div>
        <strong>{title}</strong>
        {description && <p>{description}</p>}
        <small>
          {date
            ? new Date(date).toLocaleString("en-IN")
            : "Date not recorded"}
        </small>
      </div>
    </div>
  );
}

export default AgreementDetails;
