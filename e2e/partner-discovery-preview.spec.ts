import { test, expect } from "@playwright/test";

test("partner preview preserves the chosen public source without requiring an origin", async ({ page }) => {
  await page.goto("/integration-centre");
  const consent = page.getByRole("dialog", { name: "Cookie preferences" });
  if (await consent.isVisible()) await consent.getByRole("button", { name: /reject all/i }).click();
  await page.getByLabel("Education source").selectOption("ilmvero");
  await expect(page.getByRole("link", { name: "Preview student access" }))
    .toHaveAttribute("href", "/education-partners?source=ilmvero");
  await page.getByRole("link", { name: "Preview student access" }).click();
  await expect(page).toHaveURL(/\/education-partners\?source=ilmvero$/);
});
