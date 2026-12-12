import { describe, expect, it } from "vitest";
import {
  ApiError,
  buildSubmissionPayload,
  createIdempotencyKey,
  getSubmissionErrorMessage,
  validateFormFields,
} from "@/lib/submissions";

describe("validateFormFields", () => {
  it("returns errors for blank title and missing category", () => {
    const errors = validateFormFields({ title: "   ", category: "" });
    expect(errors).toEqual({
      title: "Enter a document title before submitting.",
      category: "Select a category for this document.",
    });
  });

  it("rejects unsupported categories", () => {
    const errors = validateFormFields({
      title: "Monthly report",
      category: "Legal",
    });
    expect(errors).toEqual({
      category: "Select a category for this document.",
    });
  });

  it("returns no errors when title and category are valid", () => {
    expect(
      validateFormFields({ title: "Monthly expense report", category: "Financial" }),
    ).toEqual({});
  });
});

describe("buildSubmissionPayload", () => {
  it("trims fields and turns blank optional fields into null", () => {
    const payload = buildSubmissionPayload({
      title: "  Monthly expense report  ",
      category: "Financial",
      referenceNumber: "   ",
      notes: "",
      idempotencyKey: "11111111-1111-4111-8111-111111111111",
    });

    expect(payload).toEqual({
      title: "Monthly expense report",
      category: "Financial",
      reference_number: null,
      notes: null,
      idempotency_key: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("preserves trimmed reference number and notes when provided", () => {
    const payload = buildSubmissionPayload({
      title: "Vendor invoice",
      category: "Administrative",
      referenceNumber: "  REF-1001  ",
      notes: "  December expenses  ",
      idempotencyKey: "22222222-2222-4222-8222-222222222222",
    });

    expect(payload).toEqual({
      title: "Vendor invoice",
      category: "Administrative",
      reference_number: "REF-1001",
      notes: "December expenses",
      idempotency_key: "22222222-2222-4222-8222-222222222222",
    });
  });
});

describe("createIdempotencyKey", () => {
  it("generates unique UUID v4 strings", () => {
    const first = createIdempotencyKey();
    const second = createIdempotencyKey();
    const uuidV4Pattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    expect(first).toMatch(uuidV4Pattern);
    expect(second).toMatch(uuidV4Pattern);
    expect(first).not.toBe(second);
  });
});

describe("getSubmissionErrorMessage", () => {
  it("returns the API error message when the backend sends one", () => {
    const error = new ApiError("Already submitted with different details.", 409);
    expect(getSubmissionErrorMessage(error)).toBe(
      "Already submitted with different details.",
    );
  });

  it("hides raw fetch TypeError behind a friendly message", () => {
    expect(getSubmissionErrorMessage(new TypeError("Failed to fetch"))).toBe(
      "Could not reach the review service.",
    );
  });

  it("falls back for unknown or blank errors", () => {
    expect(getSubmissionErrorMessage(new Error("   "))).toBe(
      "Could not reach the review service.",
    );
    expect(getSubmissionErrorMessage(null)).toBe(
      "Could not reach the review service.",
    );
  });
});
