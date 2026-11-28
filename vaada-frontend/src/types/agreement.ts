
export interface Agreement {
  title: string;
  personInvolved: string;
  workDescription: string;
  price: number | null;
  currency: string;
  deadline: string;
  conditions: string[];
}

export type AgreementField =
  | "title"
  | "personInvolved"
  | "workDescription"
  | "price"
  | "deadline"
  | "conditions";

export interface ExtractionResult {
  agreement: Agreement;
  missingFields: AgreementField[];
}
