// Spielart "entdecken": frei anklicken und lernen (mit Karte oder als Kärtchen).
// Konfiguration im Thema:
//   { typ: "entdecken", titel, sammlung, karte?, felder: [{ feld, label }], markiert?, beschriftungen?, meer? }
(function () {
  "use strict";
  const { el } = Lernwelt;

  function infoKarte(eintrag, spiel) {
    const zeilen = (spiel.felder || []).filter(f => eintrag[f.feld]).map(f =>
      el("p", { class: "info-zeile" }, el("span", { class: "info-label" }, f.label + ": "), el("strong", {}, eintrag[f.feld])));
    const fakten = (eintrag.fakten || []).map(f => el("li", {}, f));
    const vorlese = [eintrag.name + "."]
      .concat((spiel.felder || []).filter(f => eintrag[f.feld]).map(f => f.label + ": " + eintrag[f.feld] + "."))
      .concat(eintrag.fakten || []).join(" ");
    return el("div", { class: "info-karte erscheinen" },
      el("div", { class: "info-kopf" },
        el("span", { class: "info-bild" }, eintrag.bild || "📍"),
        el("h3", {}, eintrag.name),
        eintrag.bildHtml ? el("span", { class: "info-flagge", html: eintrag.bildHtml }) : null,
        Lernwelt.vorleseKnopf(vorlese)),
      zeilen,
      fakten.length ? el("ul", { class: "fakten" }, fakten) : null);
  }

  Lernwelt.registriereSpielart("entdecken", {
    name: "Entdecken",
    symbol: "🔍",
    starten(ziel, spiel, thema, nr) {
      const sammlung = Lernwelt.sammlung(thema, spiel.sammlung);
      const eintraege = sammlung.eintraege;
      const key = thema.id + "/" + spiel.sammlung;
      const entdeckt = new Set(Lernwelt.daten.entdeckt[key] || []);
      const zaehler = el("span", { class: "zaehler" });
      const balken = el("div", { class: "balken-innen" });
      const info = el("div", { class: "info-bereich" },
        el("div", { class: "info-karte hinweis" }, el("p", {}, spiel.hinweis || "👆 Tippe auf ein Feld, um es zu entdecken!")));

      function aktualisiere() {
        zaehler.textContent = entdeckt.size + " von " + eintraege.length + " entdeckt";
        balken.style.width = Math.round((entdeckt.size / eintraege.length) * 100) + "%";
      }

      function waehle(eintrag) {
        Lernwelt.ton.klick();
        const neu = !entdeckt.has(eintrag.id);
        entdeckt.add(eintrag.id);
        Lernwelt.daten.entdeckt[key] = [...entdeckt];
        Lernwelt.speichern();
        if (karte) {
          karte.entferneKlasseUeberall("gewaehlt");
          karte.setzeKlasse(eintrag.karte || eintrag.id, "gewaehlt");
          karte.setzeKlasse(eintrag.karte || eintrag.id, "entdeckt");
          zeichnePunkte();
        } else {
          kachelBereich.querySelectorAll(".kachel").forEach(k => k.classList.toggle("gewaehlt", k.dataset.id === eintrag.id));
          const k = kachelBereich.querySelector('[data-id="' + eintrag.id + '"]');
          if (k) k.classList.add("entdeckt");
        }
        info.replaceChildren(infoKarte(eintrag, spiel));
        if (window.innerWidth < 800) info.scrollIntoView({ behavior: "smooth", block: "nearest" });
        aktualisiere();
        if (neu && entdeckt.size === eintraege.length) {
          Lernwelt.konfetti();
          Lernwelt.ton.fertig();
          Lernwelt.ergebnisMerken(thema.id, nr, 3);
          info.prepend(el("div", { class: "info-karte geschafft erscheinen" },
            el("h3", {}, "🏆 Alles entdeckt!"), el("p", {}, "Du hast 3 Sterne bekommen. Jetzt bist du bereit für das Quiz!")));
        }
      }

      let karte = null, kachelBereich = null;
      function zeichnePunkte() {
        if (!karte || !spiel.punktFeld) return;
        karte.leerePunkte();
        eintraege.filter(e => entdeckt.has(e.id)).forEach(e => karte.punkt(e.ort, e[spiel.punktFeld]));
      }

      let hauptbereich;
      if (spiel.karte) {
        karte = Lernwelt.zeichneKarte(spiel.karte, {
          eintraege, markiert: spiel.markiert, beschriftungen: spiel.beschriftungen, meer: spiel.meer, onKlick: waehle,
        });
        eintraege.forEach(e => entdeckt.has(e.id) && karte.setzeKlasse(e.karte || e.id, "entdeckt"));
        zeichnePunkte();
        hauptbereich = el("div", { class: "karten-rahmen" }, karte.knoten);
      } else {
        kachelBereich = el("div", { class: "kachel-gitter" }, eintraege.map(e =>
          el("button", { class: "kachel" + (entdeckt.has(e.id) ? " entdeckt" : ""), "data-id": e.id, onclick: () => waehle(e) },
            el("span", { class: "kachel-bild" }, e.bild || "❓"), el("span", {}, e.name))));
        hauptbereich = kachelBereich;
      }

      ziel.replaceChildren(
        el("div", { class: "spiel-leiste" },
          el("div", { class: "spiel-leiste-oben" }, el("strong", {}, spiel.titel), zaehler),
          el("div", { class: "balken" }, balken)),
        el("div", { class: "entdecken-layout" }, hauptbereich, info));
      aktualisiere();
    },
  });
})();
