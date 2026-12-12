import { describe, expect, it } from "vitest";
import { href, parseHash, type Route } from "../app/router";

describe("Router", () => {
  it("Hin- und Rückweg für alle Routen", () => {
    const routes: Route[] = [
      { name: "start" },
      { name: "profile-new" },
      { name: "profile-edit", id: "abc" },
      { name: "home" },
      { name: "world", moduleId: "deutschland" },
      { name: "play", moduleId: "deutschland", activityId: "zugreise" },
      { name: "practice", kind: "daily" },
      { name: "practice", kind: "review" },
      { name: "practice", kind: "custom", id: "x1" },
      { name: "passport" },
      { name: "hut" },
      { name: "certificate", moduleId: "deutschland" },
      { name: "settings" },
      { name: "parent" },
      { name: "parent", tab: "daten" },
      { name: "studio" },
      { name: "sources", moduleId: "deutschland" },
      { name: "about" },
    ];
    for (const r of routes) expect(parseHash(href(r))).toEqual(r);
  });
  it("unbekannte Routen führen zum Start", () => {
    expect(parseHash("#/gibtsnicht")).toEqual({ name: "start" });
  });
});
