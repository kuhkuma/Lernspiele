import { useEffect, useRef } from "react";
import { useActiveProfile, useStore } from "../platform/store";
import { setSfxEnabled } from "../services/audio";
import { go, useRoute } from "./router";
import { StartScreen } from "../features/profiles/StartScreen";
import { ProfileForm } from "../features/profiles/ProfileForm";
import { Home } from "../features/home/Home";
import { WorldView, SourcesView } from "../features/world/WorldView";
import { PlayActivity } from "../features/play/PlayActivity";
import { Practice } from "../features/play/Practice";
import { Passport, CertificateView } from "../features/passport/Passport";
import { Hut } from "../features/collection/Hut";
import { SettingsView } from "../features/settings/SettingsView";
import { ParentArea } from "../features/parent/ParentArea";
import { Studio } from "../features/studio/Studio";
import { About } from "../features/parent/About";
import { Ole } from "../components/Companion";

/** Lernzeit messen: nur solange die Seite sichtbar ist und kürzlich etwas angetippt wurde. */
function useLearningTime(active: boolean) {
  const addTime = useStore((s) => s.addTime);
  const last = useRef(Date.now());
  useEffect(() => {
    const touch = () => (last.current = Date.now());
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    const t = setInterval(() => {
      if (active && document.visibilityState === "visible" && Date.now() - last.current < 90_000) addTime(15);
    }, 15_000);
    return () => {
      clearInterval(t);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("keydown", touch);
    };
  }, [active, addTime]);
}

export function App() {
  const loaded = useStore((s) => s.loaded);
  const init = useStore((s) => s.init);
  const profile = useActiveProfile();
  const route = useRoute();

  useEffect(() => {
    void init();
  }, [init]);

  const s = profile?.settings;
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("large-text", Boolean(s?.largeText));
    html.classList.toggle("reduced-motion", Boolean(s?.reducedMotion));
    html.classList.toggle("contrast", Boolean(s?.accessibleColors));
    setSfxEnabled(s ? s.sfx : true);
  }, [s]);

  useLearningTime(Boolean(profile) && route.name !== "parent" && route.name !== "studio");

  const needsProfile = !["start", "profile-new", "profile-edit", "parent", "studio", "about"].includes(route.name);
  useEffect(() => {
    if (loaded && needsProfile && !profile) go({ name: "start" });
  }, [loaded, needsProfile, profile]);

  if (!loaded)
    return (
      <div className="entrance" style={{ alignItems: "center", justifyContent: "center" }}>
        <Ole size={120} />
        <p>LERNIVERSUM wird geladen …</p>
      </div>
    );
  if (needsProfile && !profile) return null;

  switch (route.name) {
    case "start":
      return <StartScreen />;
    case "profile-new":
      return <ProfileForm />;
    case "profile-edit":
      return <ProfileForm id={route.id} />;
    case "home":
      return <Home />;
    case "world":
      return <WorldView moduleId={route.moduleId} />;
    case "play":
      return <PlayActivity key={`${route.moduleId}/${route.activityId}`} moduleId={route.moduleId} activityId={route.activityId} />;
    case "practice":
      return <Practice key={`${route.kind}/${route.id ?? ""}`} kind={route.kind} id={route.id} />;
    case "passport":
      return <Passport />;
    case "hut":
      return <Hut />;
    case "certificate":
      return <CertificateView moduleId={route.moduleId} />;
    case "settings":
      return <SettingsView />;
    case "parent":
      return <ParentArea tab={route.tab} />;
    case "studio":
      return <Studio />;
    case "sources":
      return <SourcesView moduleId={route.moduleId} />;
    case "about":
      return <About />;
  }
}
