export const DOCUMENT_CATEGORIES = [
  "Financial",
  "Administrative",
  "Technical",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export type ReviewStatus =
  | "Incomplete"
  | "Manual Review"
  | "Approved"
  | "Pending Review";

export interface SubmissionPayload {
  title: string;
  category: DocumentCategory;
  reference_number: string | null;
  notes: string | null;
  idempotency_key: string;
}

export interface SubmissionRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  reference_number: string | null;
  notes: string | null;
  status: ReviewStatus;
  created_at: string;
}

export interface SubmitResult {
  record: SubmissionRecord;
  isPreview: boolean;
}

export interface FormValidationErrors {
  title?: string;
  category?: string;
}

/**
 * Generates a UUID v4 idempotency key per submission attempt.
 * Reused across validation failures and network retries so duplicate requests
 * map to one database row; rotated only after a confirmed success.
 */
export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  // Fallback for non-secure contexts where crypto.randomUUID is unavailable
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10, 16).join(""),
  ].join("-");
}

/** Client-side pre-check for fast feedback; the backend validates every field independently. */
export function validateFormFields(input: {
  title: string;
  category: string;
}): FormValidationErrors {
  const errors: FormValidationErrors = {};

  if (!input.title.trim()) {
    errors.title = "Enter a document title before submitting.";
  }

  if (!DOCUMENT_CATEGORIES.includes(input.category as DocumentCategory)) {
    errors.category = "Select a category for this document.";
  }

  return errors;
}

/** Trims input fields and normalizes blank optional values to null before sending. */
export function buildSubmissionPayload(input: {
  title: string;
  category: DocumentCategory;
  referenceNumber: string;
  notes: string;
  idempotencyKey: string;
}): SubmissionPayload {
  const trimmedRef = input.referenceNumber.trim();
  const trimmedNotes = input.notes.trim();

  return {
    title: input.title.trim(),
    category: input.category,
    reference_number: trimmedRef.length > 0 ? trimmedRef : null,
    notes: trimmedNotes.length > 0 ? trimmedNotes : null,
    idempotency_key: input.idempotencyKey,
  };
}

// Temporary local UI preview store used only when NEXT_PUBLIC_API_URL is unset.
// Authoritative processing rules and persistence belong strictly in FastAPI + PostgreSQL.
const previewIdempotencyStore = new Map<string, SubmissionRecord>();

function previewDetermineStatus(payload: SubmissionPayload): ReviewStatus {
  if (!payload.reference_number) {
    return "Incomplete";
  }
  switch (payload.category) {
    case "Financial":
      return "Manual Review";
    case "Administrative":
      return "Approved";
    case "Technical":
      return "Pending Review";
  }
}

async function previewSubmit(payload: SubmissionPayload): Promise<SubmitResult> {
  await new Promise((resolve) => setTimeout(resolve, 420));

  const existing = previewIdempotencyStore.get(payload.idempotency_key);
  if (existing) {
    return { record: existing, isPreview: true };
  }

  const record: SubmissionRecord = {
    id: createIdempotencyKey(),
    title: payload.title,
    category: payload.category,
    reference_number: payload.reference_number,
    notes: payload.notes,
    status: previewDetermineStatus(payload),
    created_at: new Date().toISOString(),
  };

  previewIdempotencyStore.set(payload.idempotency_key, record);
  return { record, isPreview: true };
}

/** An error response from the backend, preserving HTTP status (e.g. 401 for expired auth). */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getApiBaseUrl(): string | null {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  return apiUrl || null;
}

function extractApiErrorMessage(
  body: unknown,
  fallbackStatus: number,
  fallbackText: string,
): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      if (first && typeof first === "object" && "msg" in first) {
        return String((first as { msg: unknown }).msg);
      }
    }
  }
  return `${fallbackText} (status ${fallbackStatus}). Try again.`;
}

async function throwApiError(
  response: Response,
  fallbackText: string,
): Promise<never> {
  let errorBody: unknown = null;
  try {
    errorBody = await response.json();
  } catch {
    errorBody = null;
  }
  throw new ApiError(
    extractApiErrorMessage(errorBody, response.status, fallbackText),
    response.status,
  );
}

/** Maps fetch/API errors to user-readable messages without leaking raw browser network strings. */
export function getSubmissionErrorMessage(
  error: unknown,
  fallback = "Could not reach the review service.",
): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    // Browser fetch() throws TypeError on network failures / offline backend
    return fallback;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

/**
 * Submits a document to POST /submit.
 * Only sends the Bearer token — the backend derives the owner from the verified JWT.
 */
export async function submitDocument(
  payload: SubmissionPayload,
  accessToken?: string,
): Promise<SubmitResult> {
  const apiUrl = getApiBaseUrl();

  if (!apiUrl) {
    return previewSubmit(payload);
  }

  const response = await fetch(`${apiUrl}/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    await throwApiError(response, "Submission failed");
  }

  const record = (await response.json()) as SubmissionRecord;
  return { record, isPreview: false };
}

/**
 * Fetches the signed-in user's submissions from GET /submissions (newest first).
 * Never passes a user ID in the request; the backend identifies the user from the JWT.
 */
export async function fetchSubmissions(
  accessToken: string,
): Promise<SubmissionRecord[]> {
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) {
    throw new Error("The review API URL is not configured.");
  }

  const response = await fetch(`${apiUrl}/submissions`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (!response.ok) {
    await throwApiError(response, "Could not load submissions");
  }

  return (await response.json()) as SubmissionRecord[];
}
