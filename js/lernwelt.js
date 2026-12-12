// Lernwelt – Kern: Themen, Spielarten, Fortschritt, Ton, Vorlesen, Hilfsfunktionen.
(function () {
  "use strict";

  const Lernwelt = {
    themenListe: [],
    themen: {},       // id -> Thema
    spielarten: {},   // typ -> { name, symbol, starten(ziel, spiel, thema) }
    karten: {},       // id -> Karte (SVG-Daten)
  };
  window.Lernwelt = Lernwelt;

  // ---------- Registrierung ----------
  Lernwelt.registriereThema = function (thema) {
    if (!thema || !thema.id) throw new Error("Thema braucht eine id");
    Lernwelt.themen[thema.id] = thema;
  };
  Lernwelt.registriereSpielart = function (typ, def) {
    Lernwelt.spielarten[typ] = def;
  };
  Lernwelt.registriereKarten = function (karten) {
    Object.assign(Lernwelt.karten, karten);
  };

  // ---------- Skripte nachladen (funktioniert auch per Doppelklick, ohne Server) ----------
  const geladen = {};
  Lernwelt.ladeSkript = function (pfad) {
    if (!geladen[pfad]) {
      geladen[pfad] = new Promise((ok, fehler) => {
        const s = document.createElement("script");
        s.src = pfad;
        s.onload = ok;
        s.onerror = () => fehler(new Error("Konnte " + pfad + " nicht laden"));
        document.head.appendChild(s);
      });
    }
    return geladen[pfad];
  };
  Lernwelt.ladeThemaDateien = async function (thema) {
    for (const datei of thema.skripte || []) {
      await Lernwelt.ladeSkript("themen/" + thema.id + "/" + datei);
    }
  };

  // ---------- Speicher (Fortschritt im Browser) ----------
  const SPEICHER = "lernwelt-v1";
  let daten;
  try { daten = JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { daten = {}; }
  daten.spieler = daten.spieler || "";
  daten.ton = daten.ton !== false;
  daten.ergebnisse = daten.ergebnisse || {}; // "thema/spielIndex" -> { sterne, gespielt }
  daten.entdeckt = daten.entdeckt || {};     // "thema/sammlung" -> [ids]
  daten.wuensche = daten.wuensche || [];

  function speichern() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch (e) { /* privat-Modus */ }
  }
  Lernwelt.daten = daten;
  Lernwelt.speichern = speichern;

  Lernwelt.ergebnis = (themaId, nr) => daten.ergebnisse[themaId + "/" + nr] || { sterne: 0, gespielt: 0 };
  Lernwelt.ergebnisMerken = function (themaId, nr, sterne) {
    const key = themaId + "/" + nr;
    const alt = daten.ergebnisse[key] || { sterne: 0, gespielt: 0 };
    const neu = { sterne: Math.max(alt.sterne, sterne), gespielt: alt.gespielt + 1 };
    daten.ergebnisse[key] = neu;
    speichern();
    Lernwelt.zeigeSterneGesamt();
    return sterne > alt.sterne; // neuer Rekord?
  };
  Lernwelt.sterneGesamt = () => Object.values(daten.ergebnisse).reduce((s, e) => s + (e.sterne || 0), 0);
  Lernwelt.zeigeSterneGesamt = function () {
    const el = document.getElementById("sterne-gesamt");
    if (el) el.textContent = "⭐ " + Lernwelt.sterneGesamt();
  };

  // ---------- Ton (ohne Dateien, mit Web Audio) ----------
  let audio;
  function ton(folge) {
    if (!daten.ton) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime;
      folge.forEach(([freq, start, dauer, art]) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = art || "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t0 + start);
        gain.gain.exponentialRampToValueAtTime(0.18, t0 + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dauer);
        osc.connect(gain).connect(audio.destination);
        osc.start(t0 + start);
        osc.stop(t0 + start + dauer + 0.05);
      });
    } catch (e) { /* kein Ton möglich */ }
  }
  Lernwelt.ton = {
    richtig: () => ton([[660, 0, 0.12], [880, 0.1, 0.25]]),
    falsch: () => ton([[220, 0, 0.25, "triangle"], [180, 0.15, 0.3, "triangle"]]),
    klick: () => ton([[520, 0, 0.06]]),
    fertig: () => ton([[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.15], [1047, 0.45, 0.4]]),
  };
  Lernwelt.tonUmschalten = function () {
    daten.ton = !daten.ton;
    speichern();
    return daten.ton;
  };

  // ---------- Vorlesen ----------
  Lernwelt.vorlesen = function (text) {
    if (!("speechSynthesis" in window) || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, ""));
    u.lang = "de-DE";
    u.rate = 0.95;
    const stimme = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith("de"));
    if (stimme) u.voice = stimme;
    speechSynthesis.speak(u);
  };
  Lernwelt.vorleseKnopf = function (text) {
    const b = el("button", { class: "rund-knopf vorlesen", title: "Vorlesen", "aria-label": "Vorlesen" }, "🔈");
    b.onclick = (e) => { e.stopPropagation(); Lernwelt.vorlesen(typeof text === "function" ? text() : text); };
    return b;
  };

  // ---------- Konfetti ----------
  Lernwelt.konfetti = function (anzahl = 80) {
    const box = document.getElementById("konfetti");
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const farben = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93", "#ff924c"];
    for (let i = 0; i < anzahl; i++) {
      const s = document.createElement("i");
      s.style.left = Math.random() * 100 + "vw";
      s.style.background = farben[i % farben.length];
      s.style.animationDelay = Math.random() * 0.6 + "s";
      s.style.animationDuration = 1.8 + Math.random() * 1.4 + "s";
      s.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      box.appendChild(s);
      setTimeout(() => s.remove(), 4000);
    }
  };

  // ---------- Hilfsfunktionen ----------
  function el(tag, attrs, ...kinder) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
      else if (k === "html") e.innerHTML = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kinder.flat()) {
      if (k === null || k === undefined || k === false) continue;
      e.appendChild(typeof k === "string" || typeof k === "number" ? document.createTextNode(String(k)) : k);
    }
    return e;
  }
  Lernwelt.el = el;

  Lernwelt.mischen = function (liste) {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // "{name} liegt in {land}" -> mit Werten aus dem Eintrag füllen
  Lernwelt.fuellen = (vorlage, eintrag) =>
    String(vorlage).replace(/\{(\w+)\}/g, (_, k) => (eintrag[k] !== undefined ? eintrag[k] : "{" + k + "}"));

  Lernwelt.sammlung = function (thema, id) {
    const s = thema.sammlungen && thema.sammlungen[id];
    if (!s) throw new Error("Sammlung '" + id + "' fehlt im Thema " + thema.id);
    return s;
  };

  // Sterne aus Trefferquote
  Lernwelt.sterneFuer = function (punkte, max) {
    const q = max ? punkte / max : 0;
    return q >= 0.9 ? 3 : q >= 0.65 ? 2 : q >= 0.35 ? 1 : 0;
  };
  Lernwelt.sterneText = (n, max = 3) => "★".repeat(n) + "☆".repeat(max - n);

  Lernwelt.lob = () => Lernwelt.mischen(["Super!", "Richtig!", "Klasse!", "Toll gemacht!", "Spitze!", "Genau!", "Prima!", "Bravo!"])[0];
  Lernwelt.trost = () => Lernwelt.mischen(["Fast!", "Nicht ganz.", "Knapp daneben!", "Versuch es nochmal!"])[0];

  // Abschluss-Bildschirm für alle Spiele
  Lernwelt.zeigeErgebnis = function (ziel, { thema, nr, punkte, max, text, nochmal }) {
    const sterne = Lernwelt.sterneFuer(punkte, max);
    const rekord = Lernwelt.ergebnisMerken(thema.id, nr, sterne);
    const name = daten.spieler ? ", " + daten.spieler : "";
    const ueberschrift = sterne === 3 ? "Fantastisch" + name + "! 🏆" : sterne === 2 ? "Sehr gut" + name + "! 🎉" : sterne === 1 ? "Gut gemacht" + name + "! 👍" : "Weiter üben" + name + "! 💪";
    if (sterne >= 2) { Lernwelt.konfetti(); Lernwelt.ton.fertig(); }
    ziel.replaceChildren(
      el("div", { class: "ergebnis karte-box" },
        el("h2", {}, ueberschrift),
        el("div", { class: "grosse-sterne", "aria-label": sterne + " von 3 Sternen" }, Lernwelt.sterneText(sterne)),
        el("p", { class: "ergebnis-text" }, text || (punkte + " von " + max + " Punkten")),
        rekord && sterne > 0 ? el("p", { class: "rekord" }, "Neuer Rekord!") : null,
        el("div", { class: "knopf-reihe" },
          el("button", { class: "knopf gross", onclick: nochmal }, "🔁 Nochmal spielen"),
          el("a", { class: "knopf gross zweit", href: "#/thema/" + thema.id }, "⬅ Zurück zum Thema")
        )
      )
    );
    Lernwelt.vorlesen(ueberschrift + " " + (text || punkte + " von " + max + " Punkten"));
  };

  // Fortschrittsbalken + Punkte oben im Spiel
  Lernwelt.spielLeiste = function (titel) {
    const zaehler = el("span", { class: "zaehler" });
    const punkte = el("span", { class: "punkte" });
    const balken = el("div", { class: "balken-innen" });
    const leiste = el("div", { class: "spiel-leiste" },
      el("div", { class: "spiel-leiste-oben" }, el("strong", {}, titel), el("span", {}, zaehler, " ", punkte)),
      el("div", { class: "balken" }, balken));
    return {
      knoten: leiste,
      setze(nr, gesamt, p) {
        zaehler.textContent = nr + " / " + gesamt;
        punkte.textContent = "· ⭐ " + p;
        balken.style.width = Math.round(((nr - 1) / gesamt) * 100) + "%";
      },
      voll() { balken.style.width = "100%"; },
    };
  };
})();
