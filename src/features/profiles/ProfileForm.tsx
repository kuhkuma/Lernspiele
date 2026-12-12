/** Profil anlegen oder bearbeiten. Es werden bewusst keine Daten wie Geburtsdatum, Adresse oder Schule abgefragt. */
import { useState } from "react";
import { Avatar, AVATARS, AVATAR_NAMES } from "../../assets/illustrations/Illustration";
import { TopBar, Dialog } from "../../components/TopBar";
import { go } from "../../app/router";
import { useStore } from "../../platform/store";

const AGE_GROUPS = ["6–7 Jahre", "8–9 Jahre", "10–12 Jahre", "älter"];

export function ProfileForm({ id }: { id?: string }) {
  const existing = useStore((s) => s.profiles.find((p) => p.id === id));
  const create = useStore((s) => s.createProfile);
  const update = useStore((s) => s.updateProfile);
  const remove = useStore((s) => s.deleteProfile);
  const [name, setName] = useState(existing?.name ?? "");
  const [avatar, setAvatar] = useState(existing?.avatar ?? AVATARS[0]);
  const [grade, setGrade] = useState(existing?.grade ?? 3);
  const [ageGroup, setAgeGroup] = useState(existing?.ageGroup ?? AGE_GROUPS[1] ?? "");
  const [confirm, setConfirm] = useState(false);
  const valid = name.trim().length > 0;

  return (
    <>
      <TopBar back={existing ? { name: "parent", tab: "profile" } : { name: "start" }} title={existing ? "Profil bearbeiten" : "Neues Entdeckerprofil"} />
      <main className="page page-narrow">
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            if (existing) {
              update(existing.id, { name, avatar, grade, ageGroup });
              go({ name: "parent", tab: "profile" });
            } else {
              create({ name, avatar, grade, ageGroup });
              go({ name: "home" });
            }
          }}
        >
          <div className="field">
            <label htmlFor="pname">Wie soll dein Profil heißen?</label>
            <input id="pname" className="input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Vorname oder Spitzname" autoComplete="off" required />
            <span className="small muted">Ein Spitzname reicht. Der Name bleibt nur auf diesem Gerät.</span>
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="label">Wähle dein Tier</legend>
            <div className="row" style={{ gap: 10 }}>
              {AVATARS.map((a) => (
                <button key={a} type="button" className="chip" aria-pressed={avatar === a} onClick={() => setAvatar(a)} style={{ padding: 6, borderRadius: 20 }} aria-label={AVATAR_NAMES[a]}>
                  <Avatar id={a} size={64} />
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="pgrade">Klasse</label>
              <select id="pgrade" className="input" value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 7].map((g) => (
                  <option key={g} value={g}>
                    {g}. Klasse
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="page">Altersgruppe</label>
              <select id="page" className="input" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)}>
                {AGE_GROUPS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="row">
            {existing && (
              <button type="button" className="btn btn-danger" onClick={() => setConfirm(true)}>
                Profil löschen
              </button>
            )}
            <span className="spacer" />
            <button type="submit" className="btn btn-sun btn-big" disabled={!valid}>
              {existing ? "Speichern" : "Los geht's!"}
            </button>
          </div>
        </form>
      </main>
      {confirm && existing && (
        <Dialog title="Profil wirklich löschen?" onClose={() => setConfirm(false)}>
          <p>Alle Lernstände, Stempel und Sammelstücke von „{existing.name}“ werden auf diesem Gerät gelöscht. Das kann nicht rückgängig gemacht werden.</p>
          <div className="row">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </button>
            <span className="spacer" />
            <button
              type="button"
              className="btn btn-coral"
              onClick={() => {
                remove(existing.id);
                go({ name: "parent", tab: "profile" });
              }}
            >
              Endgültig löschen
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
