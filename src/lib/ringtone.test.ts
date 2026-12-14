import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { playDing, startRinging, stopRinging } from "./ringtone";

const frequencies: number[] = [];
const gains: number[] = [];
let silenced = false;
class TestAudio {
  currentTime = 0;
  destination = {};
  resume() { return Promise.resolve(); }
  createGain() {
    return {
      gain: { setValueAtTime() {}, linearRampToValueAtTime(value: number) { if (value > 0) gains.push(value); } },
      connect() {}, disconnect() {},
    };
  }
  createOscillator() {
    return {
      type: "sine", frequency: { set value(value: number) { frequencies.push(value); } },
      connect() {}, disconnect() {}, start() {}, stop() {}, onended: null,
    };
  }
}
Object.defineProperty(globalThis, "window", { configurable: true, value: {
  AudioContext: TestAudio,
  localStorage: { getItem: () => String(silenced) },
  setInterval: () => 1, clearInterval() {},
} });
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { vibrate() {} } });

describe("distinct application alert sounds", () => {
  it("silence prevents both note and incoming call audio", () => {
    silenced = true;
    playDing(); startRinging("incoming");
    assert.deepEqual(frequencies, []);
    silenced = false;
  });
  it("notes play an ascending ding at a consistent app gain", () => {
    frequencies.length = 0; gains.length = 0;
    playDing();
    assert.deepEqual(frequencies, [660, 880, 1320]);
    assert.deepEqual(gains, [0.18, 0.18, 0.18]);
    stopRinging();
  });
  it("incoming calls play a dial tone rather than the ding", () => {
    frequencies.length = 0; gains.length = 0;
    startRinging("incoming");
    assert.deepEqual(frequencies, [350, 440]);
    assert.deepEqual(gains, [0.18]);
    stopRinging();
  });
});