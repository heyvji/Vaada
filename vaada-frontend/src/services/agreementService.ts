
import type {
  Agreement,
  ExtractionResult,
} from "../types/agreement";

// --------------------------------------------------
// AGREEMENT EXTRACTION — calls /api/ai/extract
// Falls back to a blank form if Gemini key is not set (503).
// --------------------------------------------------

const API_BASE = import.meta.env.VITE_API_URL ?? "";

export async function extractAgreement(
  transcript: string
): Promise<ExtractionResult> {
  let raw: {
    creator_name?: string | null;
    other_party_name?: string | null;
    description?: string;
    amount?: number | null;
    deadline?: string | null;
    language?: string;
  } | null = null;

  try {
    const response = await fetch(`${API_BASE}/api/ai/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript, language: "auto" }),
    });

    if (response.status === 503) {
      // AI key not configured — degrade gracefully: return blank form
      // so the user can fill in details manually.
      return {
        agreement: {
          title: "",
          personInvolved: "",
          workDescription: transcript,
          price: null,
          currency: "INR",
          deadline: "",
          conditions: [],
        },
        missingFields: ["title", "personInvolved", "price", "deadline"],
      };
    }

    if (!response.ok) {
      throw new Error("AI extraction failed");
    }

    raw = await response.json();
  } catch (err) {
    // Network error — also degrade gracefully
    return {
      agreement: {
        title: "",
        personInvolved: "",
        workDescription: transcript,
        price: null,
        currency: "INR",
        deadline: "",
        conditions: [],
      },
      missingFields: ["title", "personInvolved", "price", "deadline"],
    };
  }

  if (!raw) {
    return {
      agreement: {
        title: "",
        personInvolved: "",
        workDescription: transcript,
        price: null,
        currency: "INR",
        deadline: "",
        conditions: [],
      },
      missingFields: ["title", "personInvolved", "price", "deadline"],
    };
  }

  const missing: Array<
    "title" | "personInvolved" | "workDescription" | "price" | "deadline" | "conditions"
  > = [];

  const personInvolved = raw.other_party_name ?? "";
  const workDescription = raw.description ?? "";
  const price = raw.amount ?? null;
  const deadline = raw.deadline ?? "";

  // Derive a title: "Agreement with <person>" if we have a name
  const title = personInvolved
    ? `Agreement with ${personInvolved}`
    : "";

  if (!title) missing.push("title");
  if (!personInvolved) missing.push("personInvolved");
  if (!workDescription) missing.push("workDescription");
  if (price === null || price <= 0) missing.push("price");
  if (!deadline) missing.push("deadline");

  return {
    agreement: {
      title,
      personInvolved,
      workDescription,
      price,
      currency: "INR",
      deadline,
      conditions: [],
    },
    missingFields: missing,
  };
}

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export interface SaveAgreementResult {
  agreement_id: string;
  created_at: string;
  share_url?: string;
}

export type AgreementStatus =
  | "pending"
  | "confirmed"
  | "declined"
  | "modification_requested"
  | "revised_pending_confirmation"
  | "modification_rejected"
  | "completed"
  | "disputed";

export type AgreementEventType =
  | "created"
  | "confirmed"
  | "declined"
  | "modification_requested"
  | "modification_rejected"
  | "revised"
  | "completed"
  | "disputed";

export interface AgreementEvent {
  id: string;
  type: AgreementEventType;
  description: string;
  actor: "original_party" | "second_party" | "system";
  created_at: string;
}

export interface StoredAgreement {
  agreement_id: string;
  created_at: string;
  status: AgreementStatus;
  agreement: Agreement;
  original_agreement?: Agreement;
  modification_request?: string;
  responded_at?: string;
  revision_number?: number;
  revised_at?: string;
  completed_at?: string;
  disagreement?: {
    message: string;
    created_at: string;
  };
  events: AgreementEvent[];
}

// --------------------------------------------------
// LOCAL STORAGE HELPERS
// --------------------------------------------------

const STORAGE_KEY = "vaada_agreements";

function getStoredAgreements(): StoredAgreement[] {
  try {
    const records = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    // Backward compatibility for records saved before events existed.
    return records.map((record: StoredAgreement) => ({
      ...record,
      original_agreement:
        record.original_agreement || { ...record.agreement },
      revision_number: record.revision_number ?? 1,
      events: record.events ?? [],
    }));
  } catch {
    return [];
  }
}

function updateStoredAgreements(
  records: StoredAgreement[]
) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(records)
  );
}

function createAgreementEvent(
  type: AgreementEventType,
  description: string,
  actor: AgreementEvent["actor"]
): AgreementEvent {
  return {
    id:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
    type,
    description,
    actor,
    created_at: new Date().toISOString(),
  };
}

// --------------------------------------------------
// CREATE AGREEMENT — persists to backend + localStorage
// --------------------------------------------------

export async function saveAgreement(
  agreement: Agreement
): Promise<SaveAgreementResult> {
  // Map frontend Agreement fields → backend AgreementCreate schema.
  // Backend requires min_length=1 on creator_name, other_party_name, description
  // so we provide safe fallbacks for fields the user may not have filled yet.
  const payload = {
    creator_name:      agreement.title?.trim()            || "Unnamed agreement",
    other_party_name:  agreement.personInvolved?.trim()   || "Other party",
    description:       agreement.workDescription?.trim()  || "No description provided",
    amount:            agreement.price ?? null,
    deadline:          agreement.deadline?.trim()         || null,
    language:          "English",
    transcript:        null as string | null,
  };

  let backendId: number | null = null;
  let createdAt = new Date().toISOString();

  try {
    const response = await fetch(`${API_BASE}/api/agreements/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const data = await response.json();
      backendId = data.agreement?.id ?? null;
      if (data.agreement?.created_at) {
        createdAt = data.agreement.created_at;
      }
    }
    // If backend fails we still save locally so the user doesn't lose work.
  } catch {
    // Network error — continue with local-only save
  }

  // Generate a local ID (prefixed so it's distinguishable from backend IDs)
  const randomPart =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();

  const agreementId = backendId
    ? `VAA-${backendId}`
    : `VAA-${Date.now()}-${randomPart}`;

  const savedRecord: StoredAgreement = {
    agreement_id: agreementId,
    created_at: createdAt,
    status: "pending",
    agreement: { ...agreement },
    original_agreement: { ...agreement },
    revision_number: 1,
    events: [
      createAgreementEvent(
        "created",
        "Original party created the agreement.",
        "original_party"
      ),
    ],
  };

  const records = getStoredAgreements();
  records.push(savedRecord);
  updateStoredAgreements(records);

  const url = new URL(window.location.href);
  url.searchParams.set("confirm", agreementId);
  url.hash = "";

  return {
    agreement_id: agreementId,
    created_at: createdAt,
    share_url: url.toString(),
  };
}

// --------------------------------------------------
// GET AGREEMENT
// --------------------------------------------------

export async function getAgreementById(
  agreementId: string
): Promise<StoredAgreement | null> {
  const records = getStoredAgreements();

  return (
    records.find(
      (record) => record.agreement_id === agreementId
    ) ?? null
  );
}

// --------------------------------------------------
// GET ALL AGREEMENTS
// --------------------------------------------------

export async function getAllAgreements(): Promise<StoredAgreement[]> {
  return getStoredAgreements();
}

// --------------------------------------------------
// CONFIRM OR DECLINE AGREEMENT
// --------------------------------------------------

export async function respondToAgreement(
  agreementId: string,
  response: "confirmed" | "declined"
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  const record = records[index];

  if (
    record.status !== "pending" &&
    record.status !== "revised_pending_confirmation"
  ) {
    throw new Error(
      "This agreement is no longer awaiting confirmation."
    );
  }

  const updatedRecord: StoredAgreement = {
    ...record,
    status: response,
    responded_at: new Date().toISOString(),
    events: [
      ...(record.events ?? []),
      createAgreementEvent(
        response,
        response === "confirmed"
          ? "Second party confirmed the agreement."
          : "Second party declined the agreement.",
        "second_party"
      ),
    ],
  };

  records[index] = updatedRecord;
  updateStoredAgreements(records);

  return updatedRecord;
}

// --------------------------------------------------
// REQUEST MODIFICATION
// --------------------------------------------------

export async function requestAgreementModification(
  agreementId: string,
  message: string
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  if (
    records[index].status !== "pending" &&
    records[index].status !== "revised_pending_confirmation"
  ) {
    throw new Error(
      "This agreement is no longer awaiting a response."
    );
  }

  if (!message.trim()) {
    throw new Error(
      "Please describe the requested modification."
    );
  }

  const updatedRecord: StoredAgreement = {
    ...records[index],
    status: "modification_requested",
    modification_request: message.trim(),
    responded_at: new Date().toISOString(),
    events: [
      ...(records[index].events ?? []),
      createAgreementEvent(
        "modification_requested",
        `Second party requested changes: ${message.trim()}`,
        "second_party"
      ),
    ],
  };

  records[index] = updatedRecord;
  updateStoredAgreements(records);

  return updatedRecord;
}

// --------------------------------------------------
// ACCEPT MODIFICATION REQUEST FOR REVISION
// --------------------------------------------------

export async function acceptModification(
  agreementId: string
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  const record = records[index];

  if (record.status !== "modification_requested") {
    throw new Error("No modification request is pending.");
  }

  // Keep the request visible until the revised agreement is sent.
  return record;
}

// --------------------------------------------------
// REJECT MODIFICATION
// --------------------------------------------------

export async function rejectModification(
  agreementId: string
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  const record = records[index];

  if (record.status !== "modification_requested") {
    throw new Error("No modification request is pending.");
  }

  const updatedRecord: StoredAgreement = {
    ...record,
    status: "modification_rejected",
    responded_at: new Date().toISOString(),
    events: [
      ...(record.events ?? []),
      createAgreementEvent(
        "modification_rejected",
        "Original party rejected the modification request.",
        "original_party"
      ),
    ],
  };

  records[index] = updatedRecord;
  updateStoredAgreements(records);

  return updatedRecord;
}

// --------------------------------------------------
// SEND REVISED AGREEMENT
// --------------------------------------------------

export async function sendRevisedAgreement(
  agreementId: string,
  revisedAgreement: Agreement
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  if (records[index].status !== "modification_requested") {
    throw new Error(
      "No modification request is awaiting review."
    );
  }

  const updated: StoredAgreement = {
    ...records[index],
    agreement: { ...revisedAgreement },
    status: "revised_pending_confirmation",
    revision_number: (records[index].revision_number ?? 1) + 1,
    revised_at: new Date().toISOString(),
    events: [
      ...(records[index].events ?? []),
      createAgreementEvent(
        "revised",
        "Original party sent revised terms for confirmation.",
        "original_party"
      ),
    ],
  };

  records[index] = updated;
  updateStoredAgreements(records);

  return updated;
}

// --------------------------------------------------
// MARK AGREEMENT COMPLETED
// --------------------------------------------------

export async function markAgreementCompleted(
  agreementId: string
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  if (records[index].status !== "confirmed") {
    throw new Error(
      "Only confirmed agreements can be completed."
    );
  }

  const updated: StoredAgreement = {
    ...records[index],
    status: "completed",
    completed_at: new Date().toISOString(),
    events: [
      ...(records[index].events ?? []),
      createAgreementEvent(
        "completed",
        "Agreement marked as completed.",
        "original_party"
      ),
    ],
  };

  records[index] = updated;
  updateStoredAgreements(records);

  return updated;
}

// --------------------------------------------------
// RAISE DISAGREEMENT
// --------------------------------------------------

export async function raiseAgreementDisagreement(
  agreementId: string,
  message: string
): Promise<StoredAgreement> {
  const records = getStoredAgreements();

  const index = records.findIndex(
    (record) => record.agreement_id === agreementId
  );

  if (index === -1) {
    throw new Error("Agreement not found.");
  }

  if (!message.trim()) {
    throw new Error(
      "Please describe the disagreement."
    );
  }

  const record = records[index];

  const createdAt = new Date().toISOString();

  const updated: StoredAgreement = {
    ...record,
    disagreement: {
      message: message.trim(),
      created_at: createdAt,
    },
    status: "disputed",
    events: [
      ...(record.events ?? []),
      createAgreementEvent(
        "disputed",
        `Disagreement raised: ${message.trim()}`,
        "original_party"
      ),
    ],
  };

  records[index] = updated;
  updateStoredAgreements(records);

  return updated;
}
