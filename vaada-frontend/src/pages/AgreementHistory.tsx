
import { useEffect, useState } from "react";
import {
  getAllAgreements,
} from "../services/agreementService";
import type { StoredAgreement } from "../services/agreementService";
import "./AgreementHistory.css";

interface Props {
  onOpenAgreement: (id: string) => void;
  onBack: () => void;
}

function AgreementHistory({ onOpenAgreement, onBack }: Props) {
  const [agreements, setAgreements] = useState<StoredAgreement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAllAgreements()
      .then(setAgreements)
      .catch(() => setError("Unable to load your agreements. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="history-page">
      <header className="history-header">
        <button onClick={onBack}>← Back</button>
        <span className="vaada-brand">Vaada.</span>
      </header>

      <h1>Your agreements</h1>
      <p className="history-subtitle">
        View your saved agreement records and their progress.
      </p>

      {loading ? (
        <p>Loading agreements...</p>
      ) : error ? (
        <p className="history-error">{error}</p>
      ) : agreements.length === 0 ? (
        <p>No agreements saved yet.</p>
      ) : (
        <div className="history-list">
          {agreements
            .slice()
            .reverse()
            .map((agreement) => (
              <button
                className="history-item"
                key={agreement.agreement_id}
                onClick={() =>
                  onOpenAgreement(agreement.agreement_id)
                }
              >
                <div>
                  <h2>{agreement.agreement.title}</h2>
                  <p>{agreement.agreement.personInvolved}</p>
                  <small>
                    {new Date(agreement.created_at).toLocaleDateString("en-IN")}
                  </small>
                </div>

                <span className="history-status">
                  {agreement.status.replaceAll("_", " ")}
                </span>
              </button>
            ))}
        </div>
      )}
    </main>
  );
}

export default AgreementHistory;
