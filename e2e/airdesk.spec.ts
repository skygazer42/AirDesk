import { expect, test } from "@playwright/test";

test("renders a nonblank 3D task space and handles fallback gestures", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "AirDesk" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Camera Calibration" })).toBeVisible();

  const canvas = page.getByTestId("task-space-canvas");
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(700);

  const nonblankPixels = await canvas.evaluate((node) => {
    const canvasElement = node as HTMLCanvasElement;
    const gl =
      canvasElement.getContext("webgl2", { preserveDrawingBuffer: true }) ??
      canvasElement.getContext("webgl", { preserveDrawingBuffer: true });

    if (!gl || canvasElement.width === 0 || canvasElement.height === 0) {
      return 0;
    }

    const width = canvasElement.width;
    const height = canvasElement.height;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    let nonblank = 0;
    for (let index = 0; index < pixels.length; index += 16) {
      if (pixels[index] !== 0 || pixels[index + 1] !== 0 || pixels[index + 2] !== 0 || pixels[index + 3] !== 0) {
        nonblank += 1;
      }
    }
    return nonblank;
  });

  expect(nonblankPixels).toBeGreaterThan(100);

  await page.getByRole("button", { name: "Slide" }).click();
  await expect(page.getByRole("heading", { name: "Interaction Contract" })).toBeVisible();

  await page.getByRole("button", { name: "Circle" }).click();
  await expect(page.getByRole("dialog", { name: /Direct UX Analyst/ })).toBeVisible();

  await page.getByRole("textbox", { name: "Agent command" }).fill("summarize active logs");
  await page.getByRole("button", { name: "Send command" }).click();
  await expect(page.locator(".palette-result").getByText("browser fallback")).toBeVisible();
});

test("opens a webcam stream and initializes hand tracking", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "camera startup is covered once with Chromium fake media");

  const remoteMediaPipeRequests: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (url.includes("cdn.jsdelivr.net/npm/@mediapipe") || url.includes("storage.googleapis.com/mediapipe-models")) {
      remoteMediaPipeRequests.push(url);
    }
  });

  await page.goto("/");
  await expect(page.getByText(/Ready on localhost|Detected \d+ camera/)).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();

  await expect(page.getByRole("button", { name: "Stop" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".tracking-pill")).toContainText(/camera ready|tracking/i, { timeout: 20_000 });
  expect(remoteMediaPipeRequests).toEqual([]);
});

test("keeps camera preview alive when hand tracking assets fail to load", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "camera startup is covered once with Chromium fake media");

  await page.route(/\/vendor\/mediapipe\/(wasm|models)\//, (route) => route.abort("failed"));
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();

  await expect(page.getByRole("button", { name: "Stop" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Camera preview is live, but hand tracking failed/i)).toBeVisible({ timeout: 20_000 });
});

test("keeps the mobile layout within the viewport", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile overflow check only runs in the mobile project");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "AirDesk" })).toBeVisible();

  const hasNoHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(hasNoHorizontalOverflow).toBe(true);

  await page.getByRole("button", { name: "Command" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();

  const dialogFits = await page.getByRole("dialog").evaluate((node) => {
    const bounds = (node as HTMLElement).getBoundingClientRect();
    return bounds.left >= 0 && bounds.right <= window.innerWidth;
  });
  expect(dialogFits).toBe(true);
});
