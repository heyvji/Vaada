
import type { Agreement } from "../types/agreement";
import "./AgreementReceipt.css";

type ReceiptStatus =
  | "pending"
  | "confirmed"
  | "declined";

interface Props {
  agreement: Agreement;
  agreementId: string;
  createdAt: string;
  status: ReceiptStatus;
  shareUrl?: string;
  onHome?: () => void;
  onViewDetails?: (id: string) => void;
}

function AgreementReceipt({
  agreement,
  agreementId,
  createdAt,
  status,
  shareUrl,
  onHome,
  onViewDetails,
}: Props) {
  const formattedDate = new Date(createdAt).toLocaleString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  const statusLabels: Record<ReceiptStatus, string> = {
    pending: "Awaiting confirmation",
    confirmed: "Confirmed by both parties",
    declined: "Declined",
  };

  const handleShare = async () => {
    const receiptText = [
      "Vaada Agreement Receipt",
      `Agreement ID: ${agreementId}`,
      `Title: ${agreement.title}`,
      `Person: ${agreement.personInvolved}`,
      `Work: ${agreement.workDescription}`,
      `Amount: ${agreement.currency} ${agreement.price}`,
      `Deadline: ${agreement.deadline}`,
      `Status: ${statusLabels[status]}`,
      shareUrl ? `View receipt: ${shareUrl}` : "",
      "",
      "This is a mutual agreement record, not a legal contract.",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Vaada Agreement Receipt",
          text: receiptText,
          ...(shareUrl ? { url: shareUrl } : {}),
        });
      } else {
        await navigator.clipboard.writeText(receiptText);
        alert("Receipt copied successfully!");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      try {
        await navigator.clipboard.writeText(receiptText);
        alert("Receipt copied successfully!");
      } catch {
        alert("Unable to share receipt. Please try again.");
      }
    }
  };

  const handleDownload = () => {
    window.print();
  };

  return (
    <main className="receipt-page">
      <header className="receipt-header">
        <span className="receipt-logo">Vaada.</span>
        <span className="receipt-label">AGREEMENT RECEIPT</span>
      </header>

      <section className="receipt-content">
        <div className="receipt-success-icon">
          ✓
        </div>

        <div className="receipt-intro">
          <h1>Agreement recorded!</h1>
          <p>
            Your agreement details have been saved.
            Both parties can keep a copy for reference.
          </p>
        </div>

        <div className="receipt-id-card">
          <span>UNIQUE AGREEMENT ID</span>
          <strong>{agreementId}</strong>
          <button
            type="button"
            className="copy-id"
            onClick={() => {
              navigator.clipboard.writeText(agreementId);
              alert("Agreement ID copied!");
            }}
          >
            Copy ID
          </button>
        </div>

        <div className="receipt-details">
          <div className="receipt-section-heading">
            <h2>Agreement details</h2>
            <span>Saved record</span>
          </div>

          <div className="receipt-field">
            <label>AGREEMENT TITLE</label>
            <p>{agreement.title}</p>
          </div>

          <div className="receipt-field">
            <label>PERSON INVOLVED</label>
            <p>{agreement.personInvolved}</p>
          </div>

          <div className="receipt-field">
            <label>AGREED WORK</label>
            <p>{agreement.workDescription}</p>
          </div>

          <div className="receipt-two-columns">
            <div className="receipt-field">
              <label>AGREED AMOUNT</label>
              <p className="receipt-amount">
                {agreement.currency === "INR" ? "₹" : "$"}
                {agreement.price?.toLocaleString("en-IN") ?? "—"}
              </p>
            </div>

            <div className="receipt-field">
              <label>DEADLINE</label>
              <p>{agreement.deadline}</p>
            </div>
          </div>

          {agreement.conditions.length > 0 && (
            <div className="receipt-field">
              <label>ADDITIONAL CONDITIONS</label>
              <ul className="receipt-conditions">
                {agreement.conditions.map((condition, index) => (
                  <li key={index}>{condition}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="receipt-divider" />

          <div className="receipt-meta">
            <span>Created date</span>
            <strong>{formattedDate}</strong>
          </div>

          <div className="receipt-meta">
            <span>Current status</span>
            <strong className={`receipt-status ${status}`}>
              {statusLabels[status]}
            </strong>
          </div>
        </div>

        <div className="receipt-notice">
          <span>ⓘ</span>
          <p>
            Vaada provides a record of mutual understanding.
            This receipt is not a legal contract.
          </p>
        </div>

        <div className="receipt-actions">
          <button
            type="button"
            className="receipt-share-btn"
            onClick={handleShare}
          >
            ↗ Share receipt
          </button>

          <button
            type="button"
            className="receipt-download-btn"
            onClick={handleDownload}
          >
            ↓ Download / Save as PDF
          </button>

          {onViewDetails && (
            <button
              type="button"
              className="receipt-details-btn"
              onClick={() => onViewDetails(agreementId)}
            >
              View Agreement Details
            </button>
          )}

          {onHome && (
            <button
              type="button"
              className="receipt-home-btn"
              onClick={onHome}
            >
              Back to Home
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

export default AgreementReceipt;
