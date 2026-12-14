import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addPendingAlert,
  parseAlertOutbox,
  removePendingAlert,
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
});
