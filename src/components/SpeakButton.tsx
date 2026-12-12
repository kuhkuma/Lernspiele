import { useActiveProfile } from "../platform/store";
import { speak, speechSupported } from "../services/speech";

/** Vorlesen-Knopf. Erscheint nur, wenn Sprachausgabe verfügbar und eingeschaltet ist. Kein automatisches Abspielen. */
export function SpeakButton({ text, small }: { text: string; small?: boolean }) {
  const p = useActiveProfile();
  if (!speechSupported() || (p && !p.settings.speech)) return null;
  return (
    <button
      type="button"
      className={`btn btn-ghost btn-icon ${small ? "btn-small" : ""}`}
      style={small ? { width: 42, minWidth: 42, minHeight: 42 } : undefined}
      onClick={() => speak(text, p?.settings.speechRate ?? 1)}
      aria-label="Vorlesen"
      title="Vorlesen"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        <path d="M16 8q3 4 0 8M18.5 5.5q5 6.5 0 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
