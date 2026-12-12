// Spielart "kartenquiz": "Wo liegt …?" – das richtige Gebiet auf der Karte antippen.
// Konfiguration: { typ: "kartenquiz", titel, sammlung, karte, frage: "Wo liegt {name}?", runden?, punktFeld?, markiert?, beschriftungen?, meer? }
(function () {
  "use strict";
  const { el } = Lernwelt;

  Lernwelt.registriereSpielart("kartenquiz", {
    name: "Karten-Quiz",
    symbol: "🗺️",
    starten(ziel, spiel, thema, nr) {
      const eintraege = Lernwelt.sammlung(thema, spiel.sammlung).eintraege;
      const fragen = Lernwelt.mischen(eintraege).slice(0, spiel.runden || 10);
      const leiste = Lernwelt.spielLeiste(spiel.titel);
      const frageText = el("h2", { class: "frage-text" });
      const meldung = el("div", { class: "meldung", "aria-live": "polite" });
      const weiterKnopf = el("button", { class: "knopf gross weiter versteckt" }, "Weiter ➜");
      let index = 0, punkte = 0, versuche = 0, gesperrt = false, timer = null;

      const karte = Lernwelt.zeichneKarte(spiel.karte, {
        eintraege, markiert: spiel.markiert, beschriftungen: spiel.beschriftungen, meer: spiel.meer, onKlick: klick,
      });
      const aktuell = () => fragen[index];
      const kid = e => e.karte || e.id;

      function zeigeFrage() {
        clearTimeout(timer);
        gesperrt = false;
        versuche = 0;
        ["richtig", "falsch", "loesung", "gewaehlt"].forEach(k => karte.entferneKlasseUeberall(k));
        karte.leerePunkte();
        weiterKnopf.classList.add("versteckt");
        meldung.textContent = "";
        meldung.className = "meldung";
        const text = Lernwelt.fuellen(spiel.frage || "Wo liegt {name}?", aktuell());
        frageText.replaceChildren(text, " ", Lernwelt.vorleseKnopf(text));
        leiste.setze(index + 1, fragen.length, punkte);
      }

      function klick(eintrag) {
        if (gesperrt) return;
        const richtig = aktuell();
        if (eintrag.id === richtig.id) {
          gesperrt = true;
          punkte += versuche === 0 ? 2 : 1;
          karte.setzeKlasse(kid(richtig), "richtig");
          if (spiel.punktFeld) karte.punkt(richtig.ort, richtig[spiel.punktFeld]);
          Lernwelt.ton.richtig();
          const zusatz = spiel.punktFeld && richtig[spiel.punktFeld] ? " Hauptstadt: " + richtig[spiel.punktFeld] + "." : "";
          meldung.textContent = "✅ " + Lernwelt.lob() + " Das ist " + richtig.name + "." + zusatz;
          meldung.className = "meldung gut";
          leiste.setze(index + 1, fragen.length, punkte);
          weiterKnopf.classList.remove("versteckt");
          timer = setTimeout(weiter, 2200);
        } else {
          versuche++;
          Lernwelt.ton.falsch();
          const g = karte.gebiet(kid(eintrag));
          if (g) { g.classList.remove("falsch"); void g.getBBox(); g.classList.add("falsch"); }
          if (versuche >= 2) {
            gesperrt = true;
            karte.setzeKlasse(kid(richtig), "loesung");
            if (spiel.punktFeld) karte.punkt(richtig.ort, richtig[spiel.punktFeld]);
            meldung.textContent = "Das war " + eintrag.name + ". " + richtig.name + " blinkt jetzt – schau es dir gut an!";
            meldung.className = "meldung schlecht";
            weiterKnopf.classList.remove("versteckt");
          } else {
            meldung.textContent = "❌ " + Lernwelt.trost() + " Das ist " + eintrag.name + ".";
            meldung.className = "meldung schlecht";
          }
        }
      }

      function weiter() {
        clearTimeout(timer);
        if (!frageText.isConnected) return; // Spiel wurde verlassen
        index++;
        if (index >= fragen.length) {
          leiste.voll();
          Lernwelt.zeigeErgebnis(ziel, {
            thema, nr, punkte, max: fragen.length * 2,
            text: punkte + " von " + fragen.length * 2 + " Punkten",
            nochmal: () => Lernwelt.spielarten.kartenquiz.starten(ziel, spiel, thema, nr),
          });
        } else zeigeFrage();
      }
      weiterKnopf.onclick = weiter;

      ziel.replaceChildren(leiste.knoten,
        el("div", { class: "frage-box" }, frageText, meldung, weiterKnopf),
        el("div", { class: "karten-rahmen gross" }, karte.knoten));
      zeigeFrage();
    },
  });
})();
