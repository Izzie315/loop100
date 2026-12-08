import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { silenceOf } from "./alert-preferences";

describe("device alert silence", () => {
  it("does not silence a new device", () => assert.equal(silenceOf(null), false));
  it("preserves an explicit silence choice", () => assert.equal(silenceOf("true"), true));
  it("restores sounds when silence is disabled", () => assert.equal(silenceOf("false"), false));
});