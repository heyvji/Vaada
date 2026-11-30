
import { useEffect, useState } from "react";
import AgreementCard from "../components/AgreementCard";
import AgreementStatus from "../components/AgreementStatus";
import { extractAgreement } from "../services/agreementService";
import type {
  Agreement,
  AgreementField,
} from "../types/agreement";
import "./ReviewAgreement.css";

interface Props {
  transcript: string;
  onContinue: (agreement: Agreement) => void;
  saving?: boolean;
}

function ReviewAgreement({ transcript, onContinue, saving = false, }: Props) {
  const [agreement, setAgreement] = useState<Agreement>({
    title: "",
    personInvolved: "",
    workDescription: "",
    price: null,
    currency: "INR",
    deadline: "",
    conditions: [],
  });

  const [missingFields, setMissingFields] = useState<AgreementField[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAgreement() {
      try {
        setLoading(true);
        setError("");

        const result = await extractAgreement(transcript);

        if (!active) return;

        setAgreement(result.agreement);
        setMissingFields(result.missingFields);
      } catch {
        if (active) {
          setError("Unable to extract agreement details. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgreement();

    return () => {
      active = false;
    };
  }, [transcript]);

  const updateField = <K extends keyof Agreement,>(
    field: K,
    value: Agreement[K]
  ) => {
    setAgreement((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMissingFields((previous) =>
      previous.filter((item) => item !== field)
    );
  };

  const updateCondition = (index: number, value: string) => {
    setAgreement((previous) => ({
      ...previous,
      conditions: previous.conditions.map((condition, i) =>
        i === index ? value : condition
      ),
    }));
  };

  const addCondition = () => {
    setAgreement((previous) => ({
      ...previous,
      conditions: [...previous.conditions, ""],
    }));
  };

  const removeCondition = (index: number) => {
    setAgreement((previous) => ({
      ...previous,
      conditions: previous.conditions.filter((_, i) => i !== index),
    }));
  };

  const validateAgreement = () => {
    const missing: AgreementField[] = [];

    if (!agreement.title.trim()) missing.push("title");
    if (!agreement.personInvolved.trim()) missing.push("personInvolved");
    if (!agreement.workDescription.trim()) missing.push("workDescription");
    if (agreement.price === null || agreement.price <= 0) {
      missing.push("price");
    }
    if (!agreement.deadline.trim()) missing.push("deadline");

    setMissingFields(missing);

    return missing.length === 0;
  };

  const handleContinue = () => {
    if (saving) return;
    if (!validateAgreement()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    onContinue({
      ...agreement,
      title: agreement.title.trim(),
      personInvolved: agreement.personInvolved.trim(),
      workDescription: agreement.workDescription.trim(),
      deadline: agreement.deadline.trim(),
      conditions: agreement.conditions
        .map((condition) => condition.trim())
        .filter(Boolean),
    });
  };

  if (loading) {
    return (
      <main className="review-page">
        <div className="review-loading">
          <div className="loading-spinner" />
          <h2>Understanding your agreement...</h2>
          <p>We're organising the details you shared.</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="review-page">
        <div className="review-error">
          <h2>Something went wrong</h2>
          <p>{error}</p>
          <button
            className="review-primary"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  const missingCount = missingFields.length;

  return (
    <main className="review-page">
      <header className="review-header">
        <span className="review-logo">Vaada.</span>
        <span className="review-step">Review agreement · 3</span>
      </header>

      <section className="review-content">
        <div className="review-intro">
          {missingCount === 0 ? (
            <span className="ai-label">✦ AI EXTRACTED</span>
          ) : missingCount >= 4 ? (
            <span className="ai-label ai-label--manual">✏ FILL IN DETAILS</span>
          ) : (
            <span className="ai-label ai-label--partial">◑ PARTIAL EXTRACTION</span>
          )}
          <h1>Review your agreement</h1>
          <p>
            {missingCount >= 4
              ? "AI extraction was not available — please fill in the details below."
              : missingCount > 0
              ? "We extracted some details. Fill in the highlighted fields."
              : "We've organised what you said. Check the details and make any corrections."}
          </p>
        </div>

        <AgreementStatus missingCount={missingCount} />

        <div className="agreement-form">

          <AgreementCard
            title="Agreement title"
            missing={missingFields.includes("title")}
          >
            <input
              value={agreement.title}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="Enter agreement title"
            />
          </AgreementCard>

          <AgreementCard
            title="Person involved"
            missing={missingFields.includes("personInvolved")}
          >
            <input
              value={agreement.personInvolved}
              onChange={(e) =>
                updateField("personInvolved", e.target.value)
              }
              placeholder="Enter the other person's name"
            />
          </AgreementCard>

          <AgreementCard
            title="Work description"
            missing={missingFields.includes("workDescription")}
          >
            <textarea
              rows={4}
              value={agreement.workDescription}
              onChange={(e) =>
                updateField("workDescription", e.target.value)
              }
              placeholder="Describe the agreed work"
            />
          </AgreementCard>

          <AgreementCard
            title="Agreed price"
            missing={missingFields.includes("price")}
          >
            <div className="price-input">
              <select
                value={agreement.currency}
                onChange={(e) =>
                  updateField("currency", e.target.value)
                }
              >
                <option value="INR">₹ INR</option>
                <option value="USD">$ USD</option>
              </select>

              <input
                type="number"
                min="0"
                value={agreement.price ?? ""}
                onChange={(e) =>
                  updateField(
                    "price",
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                placeholder="Enter amount"
              />
            </div>
          </AgreementCard>

          <AgreementCard
            title="Deadline"
            missing={missingFields.includes("deadline")}
          >
            <input
              value={agreement.deadline}
              onChange={(e) =>
                updateField("deadline", e.target.value)
              }
              placeholder="e.g. Friday or 15 December"
            />
          </AgreementCard>

          <AgreementCard title="Conditions">
            <div className="conditions-list">
              {agreement.conditions.map((condition, index) => (
                <div className="condition-row" key={index}>
                  <input
                    value={condition}
                    onChange={(e) =>
                      updateCondition(index, e.target.value)
                    }
                    placeholder="Enter a condition"
                  />
                  <button
                    type="button"
                    onClick={() => removeCondition(index)}
                    aria-label="Remove condition"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button
              className="add-condition"
              type="button"
              onClick={addCondition}
            >
              + Add condition
            </button>
          </AgreementCard>

        </div>

        {missingCount > 0 && (
          <div className="missing-warning">
            <h3>⚠ Details need attention</h3>
            <p>
              Some essential information is missing.
              Please fill in the highlighted fields before continuing.
            </p>
          </div>
        )}

        <div className="review-note">
          <span>ⓘ</span>
          <p>
            Please verify every detail. This is a record of mutual
            understanding, not a legal contract. Both parties will
            review and confirm the agreement separately.
          </p>
        </div>

        <button
          className="review-primary"
          onClick={handleContinue}
          disabled={saving}
        >
          {saving ? "Saving agreement..." : "Confirm details and continue →"}
        </button>

      </section>
    </main>
  );
}

export default ReviewAgreement;
