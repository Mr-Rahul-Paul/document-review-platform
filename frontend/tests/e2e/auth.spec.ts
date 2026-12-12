import { expect, test } from "@playwright/test";
import { getTestUsers, signIn } from "./helpers";

const users = getTestUsers();

test("redirects signed-out users from /form and /profile to /signin", async ({
  page,
}) => {
  await page.goto("/form");
  await page.waitForURL("**/signin");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await page.goto("/profile");
  await page.waitForURL("**/signin");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("shows validation errors and rejects wrong passwords on /signin", async ({
  page,
}) => {
  test.skip(!users, "Set TEST_USER_A_* and TEST_USER_B_* in backend/.env to run E2E tests.");

  await page.goto("/signin");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByText("Enter your email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();

  await page.getByLabel("Email").fill(users!.userA.email);
  await page.getByLabel("Password").fill("wrong-password-123");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.locator("form").getByRole("alert").last()).toContainText(
    /invalid login credentials/i,
  );
});

test("signs in, signs out, and blocks /form afterwards", async ({ page }) => {
  test.skip(!users, "Set TEST_USER_A_* and TEST_USER_B_* in backend/.env to run E2E tests.");

  await signIn(page, users!.userA);

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/signin");

  await page.goto("/form");
  await page.waitForURL("**/signin");
});
