import { test, expect } from "@playwright/test";
const learner = "00000000-0000-4000-8000-000000000001";
test("learner resumes, checks working locally and completes a saved lesson", async ({
  page,
}) => {
  const user = {
    id: learner,
    aud: "authenticated",
    role: "authenticated",
    app_metadata: {},
    user_metadata: {},
  };
  const session = {
    access_token: "synthetic.local.test",
    refresh_token: "local",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user,
  };
  await page.addInitScript(
    (data) =>
      localStorage.setItem("sb-example-auth-token", JSON.stringify(data)),
    session,
  );
  const progress = {
    user_id: learner,
    tutorial_id: "gradient-and-rate",
    last_opened_at: "2026-12-28T09:00:00Z",
    completed_at: null as string | null,
  };
  const writes: boolean[] = [];
  let uploads = 0;
  await page.route("https://example.supabase.co/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.split("/").pop();
    let json: unknown = [];
    if (path === "user_roles") json = [{ role: "student" }];
    if (path === "user") json = user;
    if (path === "user_tutorial_progress") json = [progress];
    if (path === "save_tutorial_progress") {
      const data = req.postDataJSON();
      expect(data._tutorial_id).toBe(progress.tutorial_id);
      writes.push(data._completed);
      if (data._completed) progress.completed_at = "2026-12-28T09:10:00Z";
      json = progress;
    }
    if (path === "register_session" || path === "validate_session") json = true;
    if (path === "working-hint") uploads++;
    await route.fulfill({ json });
  });
  await page.goto("/today");
  const main = page.locator("main#main-content");
  await expect(main.getByText("Gradient as a Rate of Change")).toBeVisible();
  await main.getByRole("button", { name: "Open lesson" }).click();
  await expect(main.getByText(/Lesson status saved/)).toBeVisible();
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    return canvas.toDataURL().split(",")[1];
  });
  await main
    .locator("input[type=file]")
    .setInputFiles({
      name: "synthetic.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await expect(main.getByRole("img", { name: "Your working" })).toBeVisible();
  await main.getByRole("button", { name: "Remove photo" }).click();
  await expect(main.getByRole("img", { name: "Your working" })).toHaveCount(0);
  await main.getByRole("button", { name: /A\.\s*2$/ }).click();
  await main.getByRole("button", { name: /Check.*explain/i }).click();
  await expect(main.getByText(/8\/4 = 2/)).toBeVisible();
  await main.getByRole("button", { name: "Finish lesson" }).click();
  await expect(main.getByText("Lesson complete")).toBeVisible();
  await expect.poll(() => writes).toEqual([false, true]);
  expect(uploads).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
