import type { ReactNode } from "react";
import { Avatar } from "../assets/illustrations/Illustration";
import { go, href, type Route } from "../app/router";
import { useActiveProfile } from "../platform/store";

export function TopBar({ back, title, right }: { back?: Route; title?: string; right?: ReactNode }) {
  const p = useActiveProfile();
  return (
    <header className="topbar no-print">
      {back ? (
        <a className="btn btn-ghost btn-icon" href={href(back)} aria-label="Zurück">
          ←
        </a>
      ) : (
        <span className="brand">LERNIVERSUM</span>
      )}
      {title && <span className="title">{title}</span>}
      <span className="spacer" />
      {right}
      {p && (
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => go({ name: "home" })} aria-label={`Startseite von ${p.name}`} title="Startseite" style={{ padding: 0, overflow: "hidden" }}>
          <Avatar id={p.avatar} size={48} />
        </button>
      )}
    </header>
  );
}

export function Stars({ n, max = 3 }: { n: number; max?: number }) {
  return (
    <span className="stars" aria-label={`${n} von ${max} Sternen`} role="img">
      {"★".repeat(n)}
      <span style={{ opacity: 0.25 }}>{"★".repeat(Math.max(0, max - n))}</span>
    </span>
  );
}

export function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
