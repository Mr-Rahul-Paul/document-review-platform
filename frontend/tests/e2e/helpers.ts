import fs from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import type { DocumentCategory } from "../../src/lib/submissions";

export interface TestUser {
  email: string;
  password: string;
}

function readBackendEnv(): Record<string, string> {
  const envPath = path.resolve(__dirname, "../../../backend/.env");
  if (!fs.existsSync(envPath)) return {};

  const parsed: Record<string, string> = {};
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }

  return parsed;
}

function readEnvVar(fileEnv: Record<string, string>, name: string): string {
  return (process.env[name] ?? fileEnv[name] ?? "").trim();
}

export function getTestUsers(): { userA: TestUser; userB: TestUser } | null {
  const fileEnv = readBackendEnv();
  const aEmail = readEnvVar(fileEnv, "TEST_USER_A_EMAIL");
  const aPassword = process.env.TEST_USER_A_PASSWORD ?? fileEnv.TEST_USER_A_PASSWORD ?? "";
  const bEmail = readEnvVar(fileEnv, "TEST_USER_B_EMAIL");
  const bPassword = process.env.TEST_USER_B_PASSWORD ?? fileEnv.TEST_USER_B_PASSWORD ?? "";

  if (!aEmail || !aPassword || !bEmail || !bPassword) {
    return null;
  }

  return {
    userA: { email: aEmail, password: aPassword },
    userB: { email: bEmail, password: bPassword },
  };
}

export async function signIn(page: Page, user: TestUser): Promise<void> {
  await page.goto("/signin");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/form");
  await expect(
    page.getByRole("heading", { name: "Document submission" }),
  ).toBeVisible();
}

export async function submitDocumentInUi(
  page: Page,
  options: {
    title: string;
    category: DocumentCategory;
    referenceNumber?: string;
    notes?: string;
  },
): Promise<void> {
  await page.getByLabel("Document title").fill(options.title);
  await page.locator("label", { hasText: options.category }).click();

  if (options.referenceNumber !== undefined) {
    await page.getByLabel("Reference number").fill(options.referenceNumber);
  }
  if (options.notes !== undefined) {
    await page.getByLabel("Additional notes").fill(options.notes);
  }

  await page.getByRole("button", { name: "Submit document" }).click();
}
