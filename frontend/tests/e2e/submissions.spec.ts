import crypto from "node:crypto";
import { expect, test } from "@playwright/test";
import { getTestUsers, signIn, submitDocumentInUi } from "./helpers";

const users = getTestUsers();

test.describe("document submission and isolation", () => {
  test.skip(!users, "Set TEST_USER_A_* and TEST_USER_B_* in backend/.env to run E2E tests.");

  test("validates required fields before submitting", async ({ page }) => {
    await signIn(page, users!.userA);

    await page.getByRole("button", { name: "Submit document" }).click();

    await expect(
      page.getByText("Enter a document title before submitting."),
    ).toBeVisible();
    await expect(
      page.getByText("Select a category for this document."),
    ).toBeVisible();
  });

  test("submits documents, shows review status without refresh, and lists them newest first on /profile", async ({
    page,
  }) => {
    const financialTitle = `E2E Financial ${crypto.randomUUID()}`;
    const incompleteTitle = `E2E Incomplete ${crypto.randomUUID()}`;

    await signIn(page, users!.userA);

    await submitDocumentInUi(page, {
      title: financialTitle,
      category: "Financial",
      referenceNumber: "REF-E2E-1",
      notes: "Playwright end-to-end check",
    });

    const receipt = page.getByRole("status");
    await expect(receipt).toContainText("Document submitted");
    await expect(receipt).toContainText(financialTitle);
    await expect(receipt).toContainText("Manual Review");
    await expect(receipt).not.toContainText("Preview mode");

    await submitDocumentInUi(page, {
      title: incompleteTitle,
      category: "Administrative",
      referenceNumber: "   ",
    });

    await expect(receipt).toContainText(incompleteTitle);
    await expect(receipt).toContainText("Incomplete");

    await page.getByRole("link", { name: "My submissions" }).click();
    await page.waitForURL("**/profile");

    const list = page.getByRole("list");
    await expect(list.getByText(incompleteTitle)).toBeVisible();
    await expect(list.getByText(financialTitle)).toBeVisible();

    const firstRow = list.locator("li").first();
    await expect(firstRow).toContainText(incompleteTitle);
    await expect(firstRow).toContainText("Incomplete");
  });

  test("retries after a dropped response without creating duplicate records", async ({
    page,
  }) => {
    const title = `E2E Retry ${crypto.randomUUID()}`;
    await signIn(page, users!.userA);

    let dropNextPost = true;
    await page.route("**/submit", async (route) => {
      if (dropNextPost && route.request().method() === "POST") {
        dropNextPost = false;
        // Let the first attempt reach FastAPI and Postgres, then drop the response.
        await route.fetch();
        await route.abort("failed");
        return;
      }
      await route.continue();
    });

    await submitDocumentInUi(page, {
      title,
      category: "Technical",
      referenceNumber: "REF-RETRY-1",
    });

    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Could not reach the review service.",
    );
    await expect(page.getByLabel("Document title")).toHaveValue(title);

    await page.unroute("**/submit");
    await page.getByRole("button", { name: "Submit document" }).click();

    const receipt = page.getByRole("status");
    await expect(receipt).toContainText("Document submitted");
    await expect(receipt).toContainText(title);
    await expect(receipt).toContainText("Pending Review");

    await page.getByRole("link", { name: "My submissions" }).click();
    await page.waitForURL("**/profile");

    await expect(page.getByRole("list").getByText(title)).toHaveCount(1);
  });

  test("keeps User A and User B submissions isolated across browser sessions", async ({
    browser,
  }) => {
    const titleA = `E2E User A ${crypto.randomUUID()}`;
    const titleB = `E2E User B ${crypto.randomUUID()}`;

    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    try {
      await signIn(pageA, users!.userA);
      await submitDocumentInUi(pageA, {
        title: titleA,
        category: "Administrative",
        referenceNumber: "REF-A-1",
      });
      await expect(pageA.getByRole("status")).toContainText("Approved");
    } finally {
      await contextA.close();
    }

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    try {
      await signIn(pageB, users!.userB);
      await submitDocumentInUi(pageB, {
        title: titleB,
        category: "Financial",
        referenceNumber: "REF-B-1",
      });
      await expect(pageB.getByRole("status")).toContainText("Manual Review");

      await pageB.getByRole("link", { name: "My submissions" }).click();
      await pageB.waitForURL("**/profile");

      const listB = pageB.getByRole("list");
      await expect(listB.getByText(titleB)).toBeVisible();
      await expect(listB.getByText(titleA)).toHaveCount(0);
    } finally {
      await contextB.close();
    }
  });
});
