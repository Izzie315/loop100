import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addPendingAlert,
  parseAlertOutbox,
  removePendingAlert,
  retryPendingAlerts,
  type PendingAlert,
} from "./alert-outbox";

const note: PendingAlert = { accountId: "account-a", kind: "note", id: "note-a" };

describe("pending alert delivery", () => {
  it("keeps an alert only once when delivery is retried", () => {
    const queued = addPendingAlert(addPendingAlert([], note), note);
    assert.equal(queued.length, 1);
    assert.deepEqual(queued[0], note);
  });

  it("removes only the alert that was delivered", () => {
    const call: PendingAlert = { accountId: "account-a", kind: "call", id: "call-a" };
    const remaining = removePendingAlert([note, call], note);
    assert.deepEqual(remaining, [call]);
  });

  it("keeps another account's pending alerts on a shared device", () => {
    const other: PendingAlert = { accountId: "account-b", kind: "loop", id: "loop-a" };
    const remaining = removePendingAlert([note, other], note);
    assert.deepEqual(remaining, [other]);
  });

  it("ignores damaged or unknown saved entries", () => {
    assert.deepEqual(parseAlertOutbox("not-json"), []);
    assert.deepEqual(parseAlertOutbox(JSON.stringify([note, { kind: "unknown", id: "x" }, null])), [note]);
  });

  it("retries direct, group, and call requests sequentially for the signed-in account", async () => {
    const loop: PendingAlert = { ...note, kind: "loop", id: "loop-a" };
    const call: PendingAlert = { ...note, kind: "call", id: "call-a" };
    const other: PendingAlert = { ...note, accountId: "account-b" };
    const delivered: string[] = [];
    let remaining = [note, other, loop, call];
    await retryPendingAlerts(remaining, "account-a", async (alert) => {
      delivered.push(alert.kind);
    }, (alert) => { remaining = removePendingAlert(remaining, alert); });
    assert.deepEqual(delivered, ["note", "loop", "call"]);
    assert.deepEqual(remaining, [other]);
  });

  it("retains failed requests and retries them on the next attempt", async () => {
    const call: PendingAlert = { ...note, kind: "call", id: "call-a" };
    let remaining = [note, call];
    const attempted: string[] = [];
    await retryPendingAlerts(remaining, "account-a", async (alert) => {
      attempted.push(alert.id);
      throw new Error("offline");
    }, (alert) => { remaining = removePendingAlert(remaining, alert); });
    assert.deepEqual(attempted, ["note-a"]);
    assert.deepEqual(remaining, [note, call]);
    await retryPendingAlerts(remaining, "account-a", async () => {},
      (alert) => { remaining = removePendingAlert(remaining, alert); });
    assert.deepEqual(remaining, []);
  });
});
