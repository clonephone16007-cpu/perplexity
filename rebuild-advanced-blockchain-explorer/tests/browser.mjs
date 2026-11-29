import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const root = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const active = () => page.getByRole("tabpanel").filter({ visible: true });
const step = async (label, fn) => {
  await fn();
  console.log(`PASS: ${label}`);
};
try {
  await page.goto(root, { waitUntil: "networkidle" });
  await mkdir("artifacts", { recursive: true });
  await page.screenshot({
    path: "artifacts/workspace-desktop.png",
    fullPage: true,
  });
  await step("No desktop overflow or missing page content", async () => {
    assert.ok(
      await page.getByRole("heading", { name: "Perplexity Lab." }).isVisible(),
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  });
  await step("Manual values recalculate real perplexity", async () => {
    await page.getByRole("button", { name: "Presets", exact: true }).click();
    await page.getByRole("button", { name: /Equal uncertainty Eight/ }).click();
    assert.equal(await active().getByTestId("ppl-score").textContent(), "8.00");
    await page
      .getByRole("spinbutton", {
        name: "Exact probability for token 1",
        exact: true,
      })
      .fill("0");
    await page
      .getByRole("spinbutton", {
        name: "Exact probability for token 1",
        exact: true,
      })
      .press("Enter");
    assert.equal(await active().getByTestId("ppl-score").textContent(), "∞");
    await page.getByRole("button", { name: "Reset", exact: true }).click();
  });
  await step("Token add, edit, remove, and worked calculation", async () => {
    await page.getByRole("button", { name: "Add token", exact: true }).click();
    await page.getByRole("textbox", { name: "Token text" }).fill("today");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add token", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Edit token 7: today", exact: true })
      .click();
    await page.getByRole("textbox", { name: "Token text" }).fill("yesterday");
    await page.getByRole("button", { name: "Apply changes" }).click();
    await page
      .getByRole("button", { name: "Edit token 7: yesterday", exact: true })
      .click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await page.getByRole("button", { name: "Inspect calculation" }).click();
    assert.ok(await page.getByText("Sum of −ln(p):").isVisible());
  });
  await step(
    "Private persistence, restore, and cross-browser isolation",
    async () => {
      await active().getByRole("button", { name: "Save experiment" }).click();
      await page
        .getByLabel("Experiment name", { exact: true })
        .fill("Validation notebook");
      await page.getByRole("button", { name: "Save to library" }).click();
      await page.getByRole("link", { name: "Open library" }).click();
      await page
        .getByRole("heading", { name: "Validation notebook" })
        .waitFor();
      const saved = await (
        await context.request.get(`${root}/api/experiments`)
      ).json();
      const id = saved.find((x) => x.name === "Validation notebook").id;
      const outsider = await browser.newContext();
      assert.equal(
        (
          await outsider.request.get(`${root}/api/experiments?id=${id}`)
        ).status(),
        404,
      );
      await outsider.close();
      await page
        .getByRole("link", { name: "Open", exact: true })
        .first()
        .click();
      await page.getByText("Loaded “Validation notebook”").waitFor();
      assert.equal(await active().getByRole("slider").count(), 6);
    },
  );
  await step("Real DistilGPT-2 inference and token inspection", async () => {
    await page.getByRole("tab", { name: "Model analyzer" }).click();
    await page
      .getByLabel("Your sentence", { exact: true })
      .fill("The cat sat on the mat.");
    await page
      .getByRole("button", { name: "Analyze sentence", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Token inspector" })
      .waitFor({ timeout: 60000 });
    assert.ok(
      Number(
        (await active().getByTestId("ppl-score").textContent()).replaceAll(
          ",",
          "",
        ),
      ) > 1,
    );
    assert.equal(await active().locator(".inspect-token").count(), 7);
    assert.equal(await active().locator(".prediction-row").count(), 5);
    await page.screenshot({
      path: "artifacts/analyzer-desktop.png",
      fullPage: true,
    });
  });
  await step("Controlled comparison handles an exact tie", async () => {
    await page.getByRole("tab", { name: "Sentence battle" }).click();
    await page
      .getByRole("textbox", { name: "Sentence A", exact: true })
      .fill("Hello world.");
    await page
      .getByRole("textbox", { name: "Sentence B", exact: true })
      .fill("Hello world.");
    await page
      .getByRole("button", { name: "Compare sentences", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "An even match" })
      .waitFor({ timeout: 60000 });
  });
  await step(
    "N-gram training, distributions, graph, generation, and scoring",
    async () => {
      await page.getByRole("tab", { name: "N-gram studio" }).click();
      await page
        .getByLabel("Training corpus", { exact: true })
        .fill("hello world. hello world.");
      await page.getByRole("slider", { name: /Add-k smoothing/ }).press("Home");
      await page
        .getByLabel("Test sequence", { exact: true })
        .fill("hello world");
      assert.equal(
        await page.locator(".ngram-score strong").textContent(),
        "1.00",
      );
      await page.getByRole("button", { name: "Sample next" }).click();
      assert.ok(
        (await page.locator(".builder-text").textContent()).includes("hello"),
      );
      await page
        .getByRole("button", { name: "Probability map", exact: true })
        .click();
      assert.ok(await page.locator(".heatmap").isVisible());
      await page.getByRole("button", { name: "Graph", exact: true }).click();
      assert.ok(await page.locator(".transition-svg").isVisible());
      await page
        .getByRole("button", { name: "Generate 3", exact: true })
        .click();
      assert.deepEqual(
        await page.locator(".generated-list li").allTextContents(),
        ["hello world.", "hello world.", "hello world."],
      );
      await page
        .getByRole("button", { name: "Compare with DistilGPT-2" })
        .click();
      await page.locator(".comparison-note").waitFor();
    },
  );
  await step("Library lookup and explicit deletion", async () => {
    await page
      .getByRole("link", { name: "Saved experiments", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Search saved experiments" })
      .fill("not a saved title");
    await page
      .getByRole("heading", { name: "No matching experiments" })
      .waitFor();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await page
      .getByRole("button", { name: "Delete Validation notebook" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete experiment", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "No saved experiments yet" })
      .waitFor();
  });
  await step("Guide, starter presets, and theme control", async () => {
    await page.getByRole("link", { name: "Field guide", exact: true }).click();
    await page.getByText("What happens at the limits?").click();
    assert.ok(await page.getByText(/If every probability is 1/).isVisible());
    await page.getByRole("link", { name: "Test equal uncertainty" }).click();
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="ppl-score"]')?.textContent ===
        "8.00",
    );
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
  });
  await step("Mobile viewport and functional tab navigation", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: "artifacts/workspace-mobile.png",
      fullPage: true,
    });
    for (const name of [
      "Manual playground",
      "Model analyzer",
      "Sentence battle",
      "N-gram studio",
    ]) {
      await page.getByRole("tab", { name, exact: true }).click();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Overflow in ${name}`,
      );
    }
  });
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log("All browser flows passed. No uncaught browser errors.");
} finally {
  await browser.close();
}
