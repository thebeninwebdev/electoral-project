import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import WebSocket from "ws";

const baseUrl = process.env.DEMO_URL || "http://localhost:3000";
const browserPath = process.env.CHROME_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const profile = ".qa/digital-polling-edge";
const screenshots = ".qa/screenshots";
const duplicateOnly = process.argv.includes("--duplicate-only");
mkdirSync(screenshots, { recursive: true });
rmSync(profile, { recursive: true, force: true });

const browser = spawn(browserPath, [
  "--headless",
  "--disable-gpu",
  ...(process.env.GITHUB_ACTIONS === "true" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
  "--no-first-run",
  "--remote-debugging-port=9333",
  `--user-data-dir=${profile}`,
  "about:blank",
], { stdio: "ignore" });

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function endpoint() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const pages = await fetch("http://127.0.0.1:9333/json/list").then((response) => response.json());
      if (pages[0]?.webSocketDebuggerUrl) return pages[0].webSocketDebuggerUrl;
    } catch {}
    await delay(250);
  }
  throw new Error("Browser debugging endpoint did not start.");
}

class Cdp {
  constructor(url) {
    this.id = 0;
    this.pending = new Map();
    this.socket = new WebSocket(url);
    this.ready = new Promise((resolve, reject) => {
      this.socket.once("open", resolve);
      this.socket.once("error", reject);
    });
    this.socket.on("message", (raw) => {
      const message = JSON.parse(raw.toString());
      if (!message.id) return;
      const promise = this.pending.get(message.id);
      if (!promise) return;
      this.pending.delete(message.id);
      if (message.error) promise.reject(new Error(message.error.message));
      else promise.resolve(message.result);
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    const response = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    this.socket.send(JSON.stringify({ id, method, params }));
    return response;
  }
  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  close() { this.socket.close(); }
}

const cdp = new Cdp(await endpoint());
async function navigate(path, wait = 1800) {
  await cdp.send("Page.navigate", { url: new URL(path, baseUrl).href });
  await delay(wait);
}
async function viewport(width, height = 900) {
  await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
}
async function screenshot(name) {
  const result = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
  writeFileSync(`${screenshots}/${name}.png`, Buffer.from(result.data, "base64"));
}
async function clickText(selector, text) {
  const clicked = await cdp.evaluate(`(() => { const item = [...document.querySelectorAll(${JSON.stringify(selector)})].find((node) => node.textContent.includes(${JSON.stringify(text)})); if (!item) return false; item.click(); return true; })()`);
  assert.equal(clicked, true, `Expected ${selector} containing ${text}`);
}
async function assertNoOverflow() {
  assert.equal(await cdp.evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
}
async function waitFor(expression, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await cdp.evaluate(expression).catch(() => false)) return;
    await delay(250);
  }
  throw new Error(`Timed out waiting for ${expression}`);
}

try {
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  if (duplicateOnly) await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await viewport(1280);
  await navigate("/voter-card");
  const issued = await cdp.evaluate(`fetch('/api/demo/voter-card', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({state:'Edo', lga:'Oredo'}) }).then(async r => ({ok:r.ok, body:await r.json()}))`);
  assert.equal(issued.ok, true, JSON.stringify(issued.body));
  await navigate("/dashboard", 500);
  await waitFor("document.querySelector('h1')?.textContent === 'Your elections'");
  assert.equal(await cdp.evaluate("document.querySelector('h1')?.textContent"), "Your elections");
  assert.equal(await cdp.evaluate("Boolean(document.querySelector('aside'))"), false);
  await assertNoOverflow();
  await screenshot("dashboard-desktop");

  await viewport(390, 844);
  await delay(300);
  await assertNoOverflow();
  await screenshot("dashboard-mobile");

  await viewport(1280);
  await clickText("button", "Simulate voting");
  await waitFor("document.querySelectorAll('input[type=radio]').length > 0", 30000);
  assert.equal(await cdp.evaluate("document.querySelectorAll('input[type=radio]').length > 0"), true);
  await assertNoOverflow();
  await screenshot("candidate-ballot");
  await cdp.evaluate("document.querySelector('input[type=radio]').click()");
  await delay(300);
  await screenshot("candidate-selected");
  if (!duplicateOnly) {
    await clickText("button", "Candidate information");
    await delay(350);
    assert.equal(await cdp.evaluate("document.querySelector('[role=dialog]')?.getAttribute('aria-modal')"), "true");
    await screenshot("candidate-information");
    await cdp.evaluate("document.querySelector('.sheet-close').click()");
  }
  await clickText("button", "Review ballot");
  await delay(450);
  await screenshot("ballot-review");
  await clickText("button", "Cast practice vote");
  await waitFor("Boolean(document.querySelector('.ceremony-screen')) || Boolean(document.querySelector('.vote-success'))", 20000);
  if (await cdp.evaluate("Boolean(document.querySelector('.ceremony-screen'))")) {
    await waitFor("document.querySelector('.ballot-ceremony-canvas')?.width > 0");
    assert.equal(await cdp.evaluate("document.querySelector('.ceremony-screen')?.getAttribute('aria-modal')"), "true");
    assert.equal(await cdp.evaluate("Boolean(document.querySelector('.ceremony-skip'))"), true);
    await delay(450);
    await screenshot("ballot-fold");
    await delay(1050);
    await screenshot("ballot-insertion");
    if (await cdp.evaluate("Boolean(document.querySelector('.ceremony-skip'))")) {
      await cdp.evaluate("document.querySelector('.ceremony-skip').click()");
    }
  }
  await waitFor("document.querySelector('h1')?.textContent?.includes('practice vote has been recorded')", 6000);
  assert.equal((await cdp.evaluate("document.querySelector('h1')?.textContent"))?.includes("practice vote has been recorded"), true);
  await screenshot("vote-confirmation");

  const sessionExpression = "sessionStorage.getItem('electoral-project:replay:' + location.pathname.split('/').at(-1))";
  const recordedSession = await cdp.evaluate(sessionExpression);
  assert.ok(recordedSession);
  await clickText("button", "Try voting again");
  await waitFor("document.querySelector('.duplicate-vote-feedback')?.textContent.includes('You cannot vote multiple times')");
  assert.equal(await cdp.evaluate(sessionExpression), recordedSession);
  assert.equal(await cdp.evaluate(`fetch('/api/practice/sessions/' + ${JSON.stringify(recordedSession)}).then(r => r.json()).then(d => d.total)`), 1);
  await screenshot("duplicate-vote-prevented");

  await viewport(390, 844);
  const replayLocation = await cdp.evaluate("location.pathname");
  await navigate(replayLocation, 500);
  await waitFor("document.querySelector('h1')?.textContent?.includes('practice vote has been recorded')");
  await clickText("button", "Try voting again");
  await waitFor("document.querySelector('.duplicate-vote-feedback')?.textContent.includes('You cannot vote multiple times')");
  assert.equal(await cdp.evaluate(sessionExpression), recordedSession);
  await assertNoOverflow();
  await screenshot("duplicate-vote-prevented-mobile");
  await clickText("button", "Start a new simulation");
  await waitFor("document.querySelectorAll('input[type=radio]').length > 0", 30000);
  const newSession = await cdp.evaluate(sessionExpression);
  assert.ok(newSession && newSession !== recordedSession, "A fresh simulation must use a distinct ballot session.");
  assert.equal(await cdp.evaluate(`fetch('/api/practice/sessions/' + ${JSON.stringify(newSession)}).then(r => r.json()).then(d => d.total)`), 0);
  await assertNoOverflow();
  await screenshot("candidate-ballot-mobile");

  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  assert.equal(await cdp.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"), true);
  assert.equal(await cdp.evaluate("getComputedStyle(document.querySelector('.candidate-option')).transitionDuration"), "0s");
  await cdp.evaluate("document.querySelector('input[type=radio]').click()");
  await clickText("button", "Review ballot");
  await clickText("button", "Cast practice vote");
  await waitFor("document.querySelector('h1')?.textContent?.includes('practice vote has been recorded')", 20000);
  assert.equal(await cdp.evaluate("Boolean(document.querySelector('.ceremony-screen'))"), false);
  await screenshot("reduced-motion-confirmation");
  console.log("Digital polling station browser QA passed. Screenshots:", screenshots);
} finally {
  cdp.close();
  browser.kill();
}
