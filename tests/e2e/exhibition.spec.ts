import { expect, test, type Page } from "@playwright/test";

async function enterMuseum(page: Page) {
  await page.goto("/#/museum");
  await expect(page.getByTestId("museum-ready")).toBeAttached({ timeout: 30_000 });
}

test("landing page explains the exhibition without loading the gallery", async ({ page }) => {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "An exhibition of things I've built." })).toBeVisible();
  await expect(page.getByTestId("enter-museum")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Fig" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Visit website" }).first()).toHaveAttribute("href", /https:\/\//);
  expect(urls.some((url) => url.includes("babylon"))).toBe(false);
});

test("project details, screenshots and links work without the museum", async ({ page }) => {
  await page.goto("/#/project/fig");
  const panel = page.getByTestId("project-panel");
  await expect(panel.getByRole("heading", { name: "Fig" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: "Why it exists" })).toBeVisible();
  const main = panel.getByTestId("screenshot-main");
  const first = await main.getAttribute("src");
  await panel.getByTestId("screenshot-thumb").nth(1).click();
  await expect(main).not.toHaveAttribute("src", first ?? "");
  await expect(panel.getByRole("link", { name: "Visit website" })).toHaveAttribute("href", "https://www.figsettings.com/");
  await expect(panel.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/mzbrau/fig");
  await panel.getByTestId("panel-close").click();
  await expect(panel).toHaveCount(0);
});

test("refresh returns to a usable landing page", async ({ page }) => {
  await page.goto("/");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("enter-museum")).toBeVisible();
});

test("a missing graphics context still leaves the project list", async ({ page }) => {
  await page.goto("/?webgl=0#/museum");
  await expect(page.getByTestId("fallback")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notey" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("desktop walking, collision and artwork return", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Keyboard controls are the desktop path.");
  await enterMuseum(page);
  const before = await page.evaluate(() => window.__pose());
  await page.keyboard.down("w");
  await page.waitForTimeout(450);
  await page.keyboard.up("w");
  const moved = await page.evaluate(() => window.__pose());
  expect(moved.z).toBeGreaterThan(before.z + 0.15);
  await expect(page.getByTestId("instructions")).toBeHidden();

  await page.evaluate(() => window.__pose({ x: 0, y: 1.62, z: 7.15, yaw: 0, pitch: 0 }));
  await page.keyboard.down("w");
  await page.waitForTimeout(700);
  await page.keyboard.up("w");
  const againstWall = await page.evaluate(() => window.__pose());
  expect(againstWall.z).toBeLessThan(7.7);

  await page.evaluate(() => window.__pose({ x: -3.05, y: 1.62, z: -1.35, yaw: Math.PI / 2, pitch: 0 }));
  await expect(page.getByTestId("prompt")).toContainText("Actions Insights");
  const parked = await page.evaluate(() => window.__pose());
  await page.keyboard.press("e");
  await expect(page.getByTestId("project-panel")).toContainText("Actions Insights");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("project-panel")).toHaveCount(0);
  await page.waitForFunction(() => {
    const pose = window.__pose();
    return Math.hypot(pose.x + 3.05, pose.z + 1.35) < 0.35;
  });
  const restored = await page.evaluate(() => window.__pose());
  expect(Math.abs(restored.x - parked.x)).toBeLessThan(0.35);
  expect(Math.abs(restored.z - parked.z)).toBeLessThan(0.35);
});

test("reduced motion still opens an exhibit", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Covered with the desktop gallery.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterMuseum(page);
  await page.evaluate(() => window.__pose({ x: -3.05, y: 1.62, z: -1.35, yaw: Math.PI / 2, pitch: 0 }));
  await expect(page.getByTestId("prompt")).toContainText("Actions Insights");
  await page.keyboard.press("e");
  await expect(page.getByTestId("project-panel")).toBeVisible();
});

test("mobile movement mode and viewpoint exploration", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "desktop", "Touch controls are the mobile path.");
  await enterMuseum(page);
  await expect(page.getByTestId("joystick")).toBeVisible();
  await page.getByTestId("explore-toggle").click();
  await expect(page.getByTestId("joystick")).toBeHidden();
  await expect(page.getByTestId("view-dock")).toBeVisible();
  await page.getByRole("button", { name: "Actions", exact: true }).click();
  await expect(page.getByTestId("prompt")).toContainText("Actions Insights");
  await page.getByTestId("interact").click();
  const panel = page.getByTestId("project-panel");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("screenshot-main")).toBeVisible();
  await panel.getByTestId("panel-close").click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByTestId("museum-canvas")).toBeVisible();
});
