/** Entdeckerpass mit Stempeln und Abzeichen, sowie die druckbare Entdeckerurkunde. */
import { Illustration } from "../../assets/illustrations/Illustration";
import { Ole } from "../../components/Companion";
import { TopBar } from "../../components/TopBar";
import { href } from "../../app/router";
import { availableModules, getModule, useActiveProfile, useStore } from "../../platform/store";
import { APP_NAME } from "../../platform/config";

export function Passport() {
  const profile = useActiveProfile();
  const imported = useStore((s) => s.importedModules);
  if (!profile) return null;
  const modules = availableModules({ importedModules: imported });
  return (
    <>
      <TopBar back={{ name: "home" }} title="Entdeckerpass" />
      <main className="page">
        <div className="passport">
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <Illustration id="book" size={64} />
            <div>
              <h1 style={{ color: "#fff", margin: 0 }}>Entdeckerpass</h1>
              <p style={{ margin: 0 }}>von {profile.name}</p>
            </div>
          </div>
          {modules.map((m) => {
            const sections = m.passport?.sections ?? (m.rewards.stampKinds.length ? [{ title: m.title, kinds: m.rewards.stampKinds }] : []);
            const badges = m.rewards.badges;
            const cert = profile.rewards.certificates.find((c) => c.moduleId === m.id);
            if (!sections.length && !badges.length) return null;
            return (
              <section key={m.id} className="passport-page" aria-label={m.title}>
                <h2>{m.title}</h2>
                {sections.map((s) => {
                  const ents = m.entities.filter((e) => s.kinds.includes(e.kind));
                  const got = ents.filter((e) => profile.rewards.stamps.includes(`${m.id}/${e.id}`)).length;
                  return (
                    <div key={s.title} style={{ marginBottom: 18 }}>
                      <h3>
                        {s.title} <span className="tag">{got} / {ents.length}</span>
                      </h3>
                      <div className="stamps">
                        {ents.map((e) => {
                          const has = profile.rewards.stamps.includes(`${m.id}/${e.id}`);
                          return (
                            <div key={e.id} className={`stamp ${has ? "got" : ""}`} data-stamp={e.id} aria-label={`${e.name}: ${has ? "Stempel gesammelt" : "noch kein Stempel"}`}>
                              {has && e.illustration && <Illustration id={e.illustration} size={34} />}
                              <span>{e.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {badges.length > 0 && (
                  <>
                    <h3>Abzeichen</h3>
                    <div className="row" style={{ gap: 16 }}>
                      {badges.map((b) => {
                        const has = profile.rewards.badges.includes(`${m.id}/${b.id}`);
                        return (
                          <div key={b.id} className="center" style={{ width: 150, opacity: has ? 1 : 0.45 }}>
                            <div style={{ background: has ? "#fdebc0" : "#eee6d6", borderRadius: "50%", padding: 10, display: "inline-block" }}>
                              <Illustration id={b.illustration} size={56} />
                            </div>
                            <div style={{ fontWeight: 800 }}>{b.name}</div>
                            <div className="small muted">{has ? b.description : "noch nicht verdient"}</div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
                {cert && (
                  <p style={{ marginTop: 14 }}>
                    <a className="btn btn-sun" href={href({ name: "certificate", moduleId: m.id })}>
                      Entdeckerurkunde ansehen
                    </a>
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}

export function CertificateView({ moduleId }: { moduleId: string }) {
  const profile = useActiveProfile();
  const m = getModule(moduleId);
  if (!profile || !m) return null;
  const cert = profile.rewards.certificates.find((c) => c.moduleId === m.id);
  return (
    <>
      <TopBar back={{ name: "passport" }} title="Entdeckerurkunde" />
      <main className="page">
        {cert && m.rewards.certificate ? (
          <>
            <div className="certificate stack" data-testid="certificate">
              <div className="row" style={{ justifyContent: "center", gap: 20 }}>
                <Illustration id="star" size={64} />
                <Ole mood="cheer" size={96} />
                <Illustration id="certificate" size={64} />
              </div>
              <h1>{m.rewards.certificate.title}</h1>
              <p style={{ fontSize: "1.2em" }}>Hiermit wird bestätigt, dass</p>
              <p style={{ fontFamily: "var(--font-head)", fontSize: "2.2em", fontWeight: 700, color: "var(--c-teal-dark)", margin: 0 }}>{profile.name}</p>
              <p style={{ fontSize: "1.2em", maxWidth: 560, margin: "0 auto" }}>{m.rewards.certificate.text}</p>
              <p className="muted">
                {m.title} · {new Date(cert.at).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}
              </p>
              <p className="brand">{APP_NAME}</p>
            </div>
            <div className="row no-print" style={{ justifyContent: "center", marginTop: 16 }}>
              <button type="button" className="btn btn-sun" onClick={() => window.print()}>
                Drucken
              </button>
            </div>
          </>
        ) : (
          <div className="card">Die Urkunde gibt es nach der großen Abschlussreise.</div>
        )}
      </main>
    </>
  );
}
