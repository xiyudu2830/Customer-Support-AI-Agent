function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export class TranscriptGate {
  private segments = new Map<
    number,
    { echo: boolean; interrupted: boolean; submitted: boolean }
  >();

  reset() {
    this.segments.clear();
  }

  update(
    index: number,
    text: string,
    final: boolean,
    speaking: boolean,
    spoken: string,
  ) {
    const state = this.segments.get(index) || {
      echo: false,
      interrupted: false,
      submitted: false,
    };
    this.segments.set(index, state);
    const words = normalize(text);
    // Recognition often starts with one short word from speaker playback.
    // Wait for more text before interrupting; do not permanently suppress a new question.
    if (
      speaking &&
      !final &&
      words.length <= 5 &&
      normalize(spoken).split(" ").includes(words)
    )
      return { interrupt: false, transcript: "" };
    if (speaking && words.length > 5 && normalize(spoken).includes(words))
      state.echo = true;
    if (!words || state.echo || state.submitted)
      return { interrupt: false, transcript: "" };
    const interrupt = !state.interrupted;
    state.interrupted = true;
    if (!final) return { interrupt, transcript: text };
    state.submitted = true;
    const command =
      /^(stop|pause|cancel|stop speaking|be quiet|thats enough)$/.test(words);
    return {
      interrupt,
      transcript: "",
      message: command ? undefined : text.trim(),
    };
  }
}
