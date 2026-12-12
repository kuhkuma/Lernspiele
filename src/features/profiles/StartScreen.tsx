/** Eingang ins LERNIVERSUM: Entdeckerprofil wählen oder anlegen. */
import { Avatar } from "../../assets/illustrations/Illustration";
import { Companion } from "../../components/Companion";
import { Scenery } from "../../components/Scenery";
import { go, href } from "../../app/router";
import { useStore } from "../../platform/store";
import { APP_NAME, APP_TAGLINE } from "../../platform/config";

export function StartScreen() {
  const profiles = useStore((s) => s.profiles);
  const setActive = useStore((s) => s.setActiveProfile);
  return (
    <div className="entrance">
      <div className="entrance-sky">
        <h1>{APP_NAME}</h1>
        <p style={{ fontFamily: "var(--font-head)", fontSize: "1.25rem", color: "var(--c-teal)" }}>{APP_TAGLINE}</p>
        <Scenery height={170} />
      </div>
      <main className="page page-narrow stack" style={{ flex: 1 }}>
        <Companion
          mood={profiles.length ? "happy" : "cheer"}
          text={profiles.length ? "Schön, dass du da bist! Wer geht heute auf Entdeckungsreise?" : "Hallo, ich bin Ole! Lege zuerst ein Entdeckerprofil an – dann kann das Abenteuer beginnen."}
        />
        <section aria-label="Entdeckerprofile">
          <div className="row" style={{ justifyContent: "center", gap: 18 }}>
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                className="profile-card"
                data-profile={p.name}
                onClick={() => {
                  setActive(p.id);
                  go({ name: "home" });
                }}
              >
                <Avatar id={p.avatar} size={96} />
                <span>{p.name}</span>
              </button>
            ))}
            <a className="profile-card" href={href({ name: "profile-new" })} style={{ textDecoration: "none", color: "var(--c-teal-dark)" }}>
              <svg viewBox="0 0 64 64" width="96" height="96" aria-hidden="true">
                <circle cx="32" cy="32" r="31" fill="#fbf3e4" stroke="#d9c9a8" strokeWidth="2" strokeDasharray="5 4" />
                <path d="M32 20v24M20 32h24" stroke="#1f5e5b" strokeWidth="5" strokeLinecap="round" />
              </svg>
              <span>Neues Profil</span>
            </a>
          </div>
        </section>
        <nav className="row" style={{ justifyContent: "center", marginTop: 32 }}>
          <a className="btn btn-ghost btn-small" href={href({ name: "parent" })}>
            Für Erwachsene
          </a>
          <a className="btn btn-ghost btn-small" href={href({ name: "about" })}>
            Datenschutz &amp; Info
          </a>
        </nav>
      </main>
    </div>
  );
}
