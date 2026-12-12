// Spielart "memory": Paare finden (z. B. Bundesland ↔ Hauptstadt).
// Konfiguration: { typ: "memory", titel, sammlung, paar: ["name", "hauptstadt"], symbolB?: "🏙️", paare?: 6 }
(function () {
  "use strict";
  const { el } = Lernwelt;

  Lernwelt.registriereSpielart("memory", {
    name: "Memory",
    symbol: "🃏",
    starten(ziel, spiel, thema, nr) {
      const [feldA, feldB] = spiel.paar;
      const auswahl = Lernwelt.mischen(Lernwelt.sammlung(thema, spiel.sammlung).eintraege.filter(e => e[feldA] && e[feldB]))
        .slice(0, spiel.paare || 6);
      const karten = Lernwelt.mischen(auswahl.flatMap(e => [
        { id: e.id, text: e[feldA], symbol: e.bild || "❓", seite: "a" },
        { id: e.id, text: e[feldB], symbol: spiel.symbolB || "⭐", seite: "b" },
      ]));
      const leiste = Lernwelt.spielLeiste(spiel.titel);
      const meldung = el("div", { class: "meldung", "aria-live": "polite" }, "Finde die Paare! Was gehört zusammen?");
      let offen = [], gefunden = 0, zuege = 0, sperre = false;

      const knoepfe = karten.map((k, i) => {
        const b = el("button", { class: "memo", "aria-label": "Verdeckte Karte " + (i + 1) },
          el("span", { class: "memo-innen" },
            el("span", { class: "memo-rueck" }, "🦉"),
            el("span", { class: "memo-vorn memo-" + k.seite }, el("span", { class: "memo-symbol" }, k.symbol), el("span", { class: "memo-text" }, k.text))));
        b.onclick = () => drehe(b, k);
        return b;
      });

      function stand() {
        leiste.setze(Math.min(gefunden + 1, auswahl.length), auswahl.length, zuege + " Züge");
        leiste.knoten.querySelector(".punkte").textContent = "· " + zuege + " Züge";
      }

      function drehe(b, k) {
        if (sperre || b.classList.contains("offen")) return;
        Lernwelt.ton.klick();
        b.classList.add("offen");
        b.setAttribute("aria-label", k.text);
        offen.push({ b, k });
        if (offen.length < 2) return;
        zuege++;
        const [x, y] = offen;
        if (x.k.id === y.k.id) {
          gefunden++;
          offen = [];
          setTimeout(() => {
            x.b.classList.add("gefunden"); y.b.classList.add("gefunden");
            Lernwelt.ton.richtig();
            const a = x.k.seite === "a" ? x.k : y.k, bb = x.k.seite === "a" ? y.k : x.k;
            meldung.textContent = "✅ " + Lernwelt.lob() + " " + Lernwelt.fuellen(spiel.paarText || "{a} – {b}", { a: a.text, b: bb.text });
            meldung.className = "meldung gut";
            stand();
            if (gefunden === auswahl.length) setTimeout(ende, 900);
          }, 350);
        } else {
          sperre = true;
          setTimeout(() => {
            x.b.classList.remove("offen"); y.b.classList.remove("offen");
            x.b.setAttribute("aria-label", "Verdeckte Karte"); y.b.setAttribute("aria-label", "Verdeckte Karte");
            offen = [];
            sperre = false;
          }, 1300);
        }
        stand();
      }

      function ende() {
        if (!meldung.isConnected) return;
        const max = auswahl.length * 2;
        const punkte = Math.max(0, max - (zuege - auswahl.length));
        leiste.voll();
        Lernwelt.zeigeErgebnis(ziel, {
          thema, nr, punkte, max,
          text: "Alle " + auswahl.length + " Paare in " + zuege + " Zügen gefunden!",
          nochmal: () => Lernwelt.spielarten.memory.starten(ziel, spiel, thema, nr),
        });
      }

      ziel.replaceChildren(leiste.knoten, meldung, el("div", { class: "memo-gitter" }, knoepfe));
      stand();
    },
  });
})();
