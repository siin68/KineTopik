import { test, expect } from "@playwright/test";

test.describe("Kinetopik E2E Core Flows", () => {
  test("Landing page loads with Korean hero, guest trial enters learning workspace, Hangul/Conjugation/Reader/Dictionary/Game all render cleanly", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Học tiếng Hàn",
    );
    await expect(page.getByText("Hangul 40 & Biến âm")).toBeVisible();

    // Click trial to enter guest session
    await page.getByRole("button", { name: /Học thử ngay/i }).first().click();
    await page.waitForURL(/\/learn\/topik-1-chao-hoi/, { timeout: 25000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "TOPIK 1",
    );

    // Dashboard
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Chào");

    // Hangul 40 & Phonology Lab
    await page.goto("/hangul");
    await expect(page.getByText("Bảng 40 ký tự Hangul")).toBeVisible();
    await expect(page.getByText("Máy phân tích Biến âm")).toBeVisible();

    // Conjugation & Honorifics Lab
    await page.goto("/practice/conjugation");
    await expect(page.getByText("Bảng chia động/tính từ")).toBeVisible();

    // Dictionary 54k KRDICT search
    await page.goto("/dictionary?q=학교");
    await expect(
      page.getByRole("heading", { name: /NIKL KRDICT/i }),
    ).toBeVisible();
    await expect(page.getByText("trường học").first()).toBeVisible();

    // Smart Korean Reader
    await page.goto("/practice/reading?tab=smart-reader");
    await page.getByRole("button", { name: /Phân tích đoạn văn/i }).click();
    await expect(page.getByText(/từ có biến âm/i)).toBeVisible();

    // Jinju Lantern Typing Game
    await page.goto("/games/typing");
    await expect(page.getByText("Thắp đèn Hoa đăng Jinju")).toBeVisible();
  });
});
