import { describe, expect, it } from "vitest";
import { formatDateTime, formatTime } from "@/lib/date";

describe("date formatting helpers", () => {
  it("formats valid ISO timestamps", () => {
    const iso = "2026-12-12T10:30:00Z";
    expect(formatTime(iso)).not.toBe("Just now");
    expect(formatDateTime(iso)).not.toBe("Unknown date");
  });

  it("returns fallback strings for invalid dates", () => {
    expect(formatTime("not-a-date")).toBe("Just now");
    expect(formatTime("not-a-date", "Unavailable")).toBe("Unavailable");
    expect(formatDateTime("not-a-date")).toBe("Unknown date");
    expect(formatDateTime("not-a-date", "Missing")).toBe("Missing");
  });
});
