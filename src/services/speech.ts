/** Sprachausgabe über die Browser-Sprachsynthese (lokal, keine Cloud). Optional und abschaltbar. */
export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

let germanVoice: SpeechSynthesisVoice | null | undefined;
function voice(): SpeechSynthesisVoice | null {
  if (germanVoice !== undefined && germanVoice !== null) return germanVoice;
  const voices = window.speechSynthesis.getVoices();
  germanVoice = voices.find((v) => v.lang === "de-DE" && v.localService) ?? voices.find((v) => v.lang.startsWith("de")) ?? null;
  return germanVoice;
}

export function speak(text: string, rate = 1): void {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[–—]/g, ", "));
  u.lang = "de-DE";
  u.rate = Math.min(1.4, Math.max(0.6, rate));
  const v = voice();
  if (v) u.voice = v;
  synth.speak(u);
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}
