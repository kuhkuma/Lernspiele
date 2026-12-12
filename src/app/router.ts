/**
 * Minimaler Hash-Router (ohne Abhängigkeit). Hash-Routen funktionieren auf statischem Hosting
 * und offline ohne Server-Umleitungen.
 */
import { useEffect, useState } from "react";

export type Route =
  | { name: "start" }
  | { name: "profile-new" }
  | { name: "profile-edit"; id: string }
  | { name: "home" }
  | { name: "world"; moduleId: string }
  | { name: "play"; moduleId: string; activityId: string }
  | { name: "practice"; kind: "daily" | "review" | "custom"; id?: string }
  | { name: "passport" }
  | { name: "hut" }
  | { name: "certificate"; moduleId: string }
  | { name: "settings" }
  | { name: "parent"; tab?: string }
  | { name: "studio" }
  | { name: "sources"; moduleId: string }
  | { name: "about" };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [a, b, c] = parts;
  switch (a) {
    case undefined:
      return { name: "start" };
    case "profil":
      return b === "neu" ? { name: "profile-new" } : b ? { name: "profile-edit", id: b } : { name: "start" };
    case "home":
      return { name: "home" };
    case "welt":
      return b ? { name: "world", moduleId: b } : { name: "home" };
    case "spiel":
      return b && c ? { name: "play", moduleId: b, activityId: c } : { name: "home" };
    case "ueben":
      return { name: "practice", kind: b === "wiederholen" ? "review" : b === "auftrag" ? "custom" : "daily", ...(c ? { id: c } : {}) };
    case "pass":
      return { name: "passport" };
    case "huette":
      return { name: "hut" };
    case "urkunde":
      return b ? { name: "certificate", moduleId: b } : { name: "passport" };
    case "einstellungen":
      return { name: "settings" };
    case "eltern":
      return b === "studio" ? { name: "studio" } : { name: "parent", ...(b ? { tab: b } : {}) };
    case "quellen":
      return b ? { name: "sources", moduleId: b } : { name: "home" };
    case "info":
      return { name: "about" };
    default:
      return { name: "start" };
  }
}

export function href(r: Route): string {
  switch (r.name) {
    case "start":
      return "#/";
    case "profile-new":
      return "#/profil/neu";
    case "profile-edit":
      return `#/profil/${encodeURIComponent(r.id)}`;
    case "home":
      return "#/home";
    case "world":
      return `#/welt/${encodeURIComponent(r.moduleId)}`;
    case "play":
      return `#/spiel/${encodeURIComponent(r.moduleId)}/${encodeURIComponent(r.activityId)}`;
    case "practice":
      return `#/ueben/${r.kind === "review" ? "wiederholen" : r.kind === "custom" ? "auftrag" : "heute"}${r.id ? `/${encodeURIComponent(r.id)}` : ""}`;
    case "passport":
      return "#/pass";
    case "hut":
      return "#/huette";
    case "certificate":
      return `#/urkunde/${encodeURIComponent(r.moduleId)}`;
    case "settings":
      return "#/einstellungen";
    case "parent":
      return `#/eltern${r.tab ? `/${r.tab}` : ""}`;
    case "studio":
      return "#/eltern/studio";
    case "sources":
      return `#/quellen/${encodeURIComponent(r.moduleId)}`;
    case "about":
      return "#/info";
  }
}

export function go(r: Route): void {
  const h = href(r);
  if (window.location.hash !== h) window.location.hash = h;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}
