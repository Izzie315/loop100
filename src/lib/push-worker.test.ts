import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

async function notification(silenced: boolean, foreground = false, kind = "note") {
  const listeners = new Map<string, (event: unknown) => void>();
  let options: Record<string, unknown> | undefined;
  let pending: Promise<void> | undefined;
  const db = {
    close() {},
    transaction() {
      const tx = {
        oncomplete: () => {},
        objectStore() {
          const read = { result: silenced, onsuccess: () => {}, onerror: () => {} };
          return { get() { queueMicrotask(() => { read.onsuccess(); tx.oncomplete(); }); return read; } };
        },
      };
      return tx;
    },
  };
  runInNewContext(readFileSync(new URL("../../public/push-sw.js", import.meta.url), "utf8"), {
    URL,
    indexedDB: { open() {
      const request = { result: db, onsuccess: () => {}, onerror: () => {}, onupgradeneeded: () => {} };
      queueMicrotask(() => request.onsuccess());
      return request;
    } },
    self: {
      addEventListener: (name: string, handler: (event: unknown) => void) => listeners.set(name, handler),
      clients: { matchAll: async () => foreground ? [{ visibilityState: "visible" }] : [] },
      registration: { showNotification: async (_title: string, value: Record<string, unknown>) => { options = value; } },
    },
  });
  const push = listeners.get("push");
  assert.ok(push);
  push({ data: { json: () => ({ title: "TalkLoop", tag: "check", kind }) }, waitUntil: (value: Promise<void>) => { pending = value; } });
  await pending;
  assert.ok(options);
  return options;
}

describe("background notification choices", () => {
  it("requests an audible banner for an unsilenced background note", async () => {
    const options = await notification(false);
    assert.equal(options["silent"], false);
    assert.equal(options["renotify"], true);
    assert.equal(JSON.stringify(options["vibrate"]), "[200]");
  });
  it("silence suppresses vibration and notification sound", async () => {
    const options = await notification(true, false, "call");
    assert.equal(options["silent"], true);
    assert.equal("vibrate" in options, false);
  });
  it("requests a distinct repeated vibration for incoming calls", async () => {
    const options = await notification(false, false, "call");
    assert.equal(options["requireInteraction"], true);
    assert.equal(JSON.stringify(options["vibrate"]), "[400,200,400,200,400]");
  });
  it("avoids double sound when the visible app already plays it", async () => {
    assert.equal((await notification(false, true))["silent"], true);
  });
});