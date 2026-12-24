import {expect,test} from "@playwright/test";
test("an unauthenticated checkout return shows recovery sign-in without starting another checkout",async({page})=>{
 await page.goto("/select-subjects?checkout=success&session_id=cs_test_fixture");
 await expect(page).toHaveURL(/\/auth$/);
 await expect(page.getByText("Resume your checkout verification")).toBeVisible();
 await expect(page.getByText("cs_test_fixture")).toHaveCount(0);
 await expect(page.getByRole("heading",{name:/Welcome back/i})).toBeVisible();
});
test("a malformed checkout return cannot become a post-login navigation hint",async({page})=>{
 await page.goto("/select-subjects?checkout=success&session_id=cs_a&session_id=cs_b");
 await expect(page).toHaveURL(/\/auth$/);
 await expect(page.getByText("Resume your checkout verification")).toHaveCount(0);
});
