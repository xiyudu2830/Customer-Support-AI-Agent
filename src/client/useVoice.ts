import { useCallback, useEffect, useRef, useState } from "react";
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface Recognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((e: {
        results: ArrayLike<RecognitionResult>;
        resultIndex: number;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
  webkitAudioContext?: typeof AudioContext;
};
export function useVoice(
  onMessage: (text: string) => void,
  onInterrupt: () => void,
) {
  const [active, setActive] = useState(false),
    [listening, setListening] = useState(false),
    [speaking, setSpeaking] = useState(false),
    [transcript, setTranscript] = useState(""),
    [error, setError] = useState(""),
    [levels, setLevels] = useState<number[]>(Array(32).fill(3));
  const recognition = useRef<Recognition | null>(null),
    stream = useRef<MediaStream | null>(null),
    audio = useRef<AudioContext | null>(null),
    frame = useRef(0),
    enabled = useRef(false),
    speakingRef = useRef(false),
    lastSpoken = useRef("");
  const messageRef = useRef(onMessage),
    interruptRef = useRef(onInterrupt);
  messageRef.current = onMessage;
  interruptRef.current = onInterrupt;
  const supported =
    !!(
      (window as SpeechWindow).SpeechRecognition ||
      (window as SpeechWindow).webkitSpeechRecognition
    ) &&
    "speechSynthesis" in window &&
    !!navigator.mediaDevices;
  const silence = useCallback(() => {
    window.speechSynthesis?.cancel();
    speakingRef.current = false;
    setSpeaking(false);
  }, []);
  const stop = useCallback(() => {
    enabled.current = false;
    recognition.current?.abort();
    recognition.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    cancelAnimationFrame(frame.current);
    void audio.current?.close();
    audio.current = null;
    silence();
    setActive(false);
    setListening(false);
    setTranscript("");
    setLevels(Array(32).fill(3));
  }, [silence]);
  const start = useCallback(async () => {
    setError("");
    if (!supported) {
      setError(
        "Live voice needs Chrome or Edge with speech recognition and a microphone. You can continue in chat.",
      );
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      enabled.current = true;
      setActive(true);
      const Audio =
        window.AudioContext || (window as SpeechWindow).webkitAudioContext!;
      audio.current = new Audio();
      const analyser = audio.current.createAnalyser();
      analyser.fftSize = 128;
      audio.current.createMediaStreamSource(stream.current).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let previous = 0;
      const animate = (time: number) => {
        if (!enabled.current) return;
        if (time - previous > 65) {
          analyser.getByteFrequencyData(data);
          setLevels(
            Array.from({ length: 32 }, (_, i) => Math.max(3, data[i] * 0.24)),
          );
          previous = time;
        }
        frame.current = requestAnimationFrame(animate);
      };
      frame.current = requestAnimationFrame(animate);
      const Constructor =
        (window as SpeechWindow).SpeechRecognition ||
        (window as SpeechWindow).webkitSpeechRecognition!;
      const rec = new Constructor();
      recognition.current = rec;
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";
      rec.onresult = (e) => {
        let interim = "",
          final = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) final += e.results[i][0].transcript;
          else interim += e.results[i][0].transcript;
        }
        setTranscript(interim || final);
        const words = (interim || final).toLowerCase().trim();
        // Ignore a recognizable echo of our own output; a new utterance interrupts playback.
        const echo =
          speakingRef.current &&
          words.length > 5 &&
          lastSpoken.current.toLowerCase().includes(words);
        if (words && !echo && speakingRef.current) {
          silence();
          interruptRef.current();
        }
        if (final.trim() && !echo) {
          silence();
          interruptRef.current();
          messageRef.current(final.trim());
          setTranscript("");
        }
      };
      rec.onerror = (e) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        setError(
          e.error === "not-allowed"
            ? "Microphone permission was denied. Allow microphone access in browser settings."
            : `Speech recognition error: ${e.error}. Try restarting voice.`,
        );
        if (e.error === "not-allowed") stop();
      };
      rec.onend = () => {
        setListening(false);
        if (enabled.current) {
          try {
            rec.start();
            setListening(true);
          } catch {
            setError("Voice recognition stopped. Restart voice to reconnect.");
          }
        }
      };
      rec.start();
      setListening(true);
    } catch (e) {
      stop();
      setError(
        e instanceof Error
          ? `Microphone unavailable: ${e.message}`
          : "Could not access your microphone.",
      );
    }
  }, [supported, silence, stop]);
  const speak = useCallback(
    (text: string) => {
      if (!enabled.current) return;
      silence();
      const clean = text
        .replace(/\[[a-z][a-z0-9-]*\]/g, "")
        .replace(/[*`#]/g, "");
      lastSpoken.current = clean;
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = "en-US";
      utterance.rate = 1;
      utterance.onstart = () => {
        speakingRef.current = true;
        setSpeaking(true);
      };
      utterance.onend = () => {
        speakingRef.current = false;
        setSpeaking(false);
      };
      utterance.onerror = () => {
        speakingRef.current = false;
        setSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    },
    [silence],
  );
  useEffect(() => () => stop(), [stop]);
  return {
    active,
    listening,
    speaking,
    transcript,
    error,
    levels,
    supported,
    start,
    stop,
    speak,
    silence,
    clearError: () => setError(""),
  };
}
