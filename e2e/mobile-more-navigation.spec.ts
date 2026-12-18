import { test, expect } from "@playwright/test";

test("mobile More menu exposes useful resources without requiring an account", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile navigation only");
  await page.goto("/subjects");
  await page.getByRole("button", { name: "More" }).click();
  const clinic = page.getByRole("menuitem", { name: /Q&A Clinic/i });
  await expect(clinic).toBeVisible();
  await clinic.click();
  await expect(page).toHaveURL(/\/qa-clinic$/);
});

test("bottom tools sheet offers public navigation and closes on selection", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile navigation only");
  await page.goto("/subjects");
  const consent = page.getByRole("dialog", { name: "Cookie preferences" });
  await expect(consent).toBeVisible();
  await consent.getByRole("button", { name: /reject all/i }).click();
  await expect(consent).not.toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("button", { name: "All tools" }).click();
  const sheet = page.getByRole("dialog", { name: "All tools" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Content", exact: true })).toHaveCount(0);
  await sheet.getByRole("link", { name: /Q&A Clinic/i }).click();
  await expect(page).toHaveURL(/\/qa-clinic$/);
  await expect(sheet).not.toBeVisible();
});

test("workspace finder filters only available tools and closes after navigation", async ({page}, testInfo) => {
  await page.goto("/subjects");
  const consent=page.getByRole("dialog",{name:"Cookie preferences"});
  await expect(consent).toBeVisible();
  await consent.getByRole("button",{name:/reject all/i}).click();
  await expect(consent).not.toBeVisible();
  if(testInfo.project.name==="mobile-chromium"){
    await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("button",{name:"All tools"}).click();
  }else{
    await page.getByRole("button",{name:"Find a tool"}).click();
  }
  const sheet=page.getByRole("dialog",{name:"All tools"});
  const query=sheet.getByRole("searchbox",{name:"Find a tool"});
  await query.fill("admin generate");
  await expect(sheet.getByText("No matching tools. Try another search.")).toBeVisible();
  await query.fill("SchoolDash");
  await expect(sheet.getByRole("link",{name:"Student access"})).toBeVisible();
  await expect(sheet.getByRole("link",{name:"Subjects",exact:true})).toHaveCount(0);
  await sheet.getByRole("link",{name:"Student access"}).click();
  await expect(page).toHaveURL(/\/education-partners$/);
  await expect(sheet).not.toBeVisible();
});
