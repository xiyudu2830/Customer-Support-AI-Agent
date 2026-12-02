import { describe, expect, it } from "vitest";
import { TranscriptGate } from "../src/client/voice-transcript";

describe("Voice turn boundaries", () => {
  it("does not interrupt on a short partial echo before enough words arrive", () => {
    const gate = new TranscriptGate();
    expect(
      gate.update(0, "Your", false, true, "Your refund is approved.").interrupt,
    ).toBe(false);
    expect(
      gate.update(0, "Your refund", false, true, "Your refund is approved.")
        .interrupt,
    ).toBe(false);
    expect(
      gate.update(0, "Your refund is approved", true, false, "").message,
    ).toBeUndefined();
  });
  it("accepts a new question that starts with a word shared with playback", () => {
    const gate = new TranscriptGate();
    expect(
      gate.update(0, "Your", false, true, "Your refund is approved.").interrupt,
    ).toBe(false);
    expect(
      gate.update(0, "Your API limits", false, true, "Your refund is approved.")
        .interrupt,
    ).toBe(true);
    expect(
      gate.update(0, "Your API limits, please?", true, false, "").message,
    ).toBe("Your API limits, please?");
  });
  it("interrupts on interim speech and submits a final utterance once", () => {
    const gate = new TranscriptGate();
    expect(
      gate.update(0, "Actually", false, true, "Your refund is approved")
        .interrupt,
    ).toBe(true);
    expect(
      gate.update(0, "Actually where are invoices", false, false, "").interrupt,
    ).toBe(false);
    expect(
      gate.update(0, "Actually where are invoices?", true, false, "").message,
    ).toBe("Actually where are invoices?");
    expect(
      gate.update(0, "Actually where are invoices?", true, false, "").message,
    ).toBeUndefined();
  });
  it("keeps recognized speaker echo suppressed after playback ends", () => {
    const gate = new TranscriptGate();
    expect(
      gate.update(0, "Your refund", false, true, "Your refund is approved.")
        .interrupt,
    ).toBe(false);
    expect(
      gate.update(0, "Your refund is approved", true, false, "").message,
    ).toBeUndefined();
    expect(
      gate.update(1, "Where are my invoices?", true, false, "").message,
    ).toBe("Where are my invoices?");
  });
  it.each(["Stop.", "Pause", "Stop speaking", "That's enough!"])(
    "treats %s as an interruption without a new support question",
    (command) => {
      const result = new TranscriptGate().update(0, command, true, false, "");
      expect(result.interrupt).toBe(true);
      expect(result.message).toBeUndefined();
    },
  );
  it("accepts fresh result indices after recognition reconnects", () => {
    const gate = new TranscriptGate();
    gate.update(0, "Hello", true, false, "");
    gate.reset();
    expect(gate.update(0, "API limits?", true, false, "").message).toBe(
      "API limits?",
    );
  });
});
