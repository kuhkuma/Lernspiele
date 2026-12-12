// Spielart "quiz": Multiple-Choice.
// Zwei Varianten (auch kombinierbar):
//  a) automatisch aus einer Sammlung:
//     { typ: "quiz", titel, sammlung, frage: "Was ist die Hauptstadt von {name}?", antwort: "hauptstadt", runden?, erklaerung?, bildFeld? }
//     (bildFeld: Feld mit SVG/HTML-Bild, z. B. eine Flagge – wird statt des Emojis gezeigt)
//  b) feste Fragen:
//     { typ: "quiz", titel, fragen: [{ frage, richtig, falsch: [..], erklaerung?, bild?, bildHtml? }], runden? }
(function () {
  "use strict";
  const { el } = Lernwelt;

  function erzeugeFragen(spiel, thema) {
    const fragen = [];
    if (spiel.sammlung) {
      const eintraege = Lernwelt.sammlung(thema, spiel.sammlung).eintraege.filter(e => e[spiel.antwort]);
      for (const e of eintraege) {
        const andere = Lernwelt.mischen(
          [...new Set(eintraege.filter(x => x[spiel.antwort] !== e[spiel.antwort]).map(x => x[spiel.antwort]))]
        ).slice(0, (spiel.antworten || 4) - 1);
        fragen.push({
          frage: Lernwelt.fuellen(spiel.frage, e),
          richtig: e[spiel.antwort],
          falsch: andere,
          bild: spiel.zeigeBild === false ? null : e.bild,
          bildHtml: spiel.bildFeld ? e[spiel.bildFeld] : null,
          erklaerung: spiel.erklaerung ? Lernwelt.fuellen(spiel.erklaerung, e) : null,
        });
      }
    }
    if (spiel.fragen) fragen.push(...spiel.fragen);
    return Lernwelt.mischen(fragen).slice(0, spiel.runden || 10);
  }

  Lernwelt.registriereSpielart("quiz", {
    name: "Quiz",
    symbol: "❓",
    starten(ziel, spiel, thema, nr) {
      const fragen = erzeugeFragen(spiel, thema);
      const leiste = Lernwelt.spielLeiste(spiel.titel);
      const box = el("div", { class: "quiz-box" });
      let index = 0, punkte = 0;

      function zeige() {
        const f = fragen[index];
        leiste.setze(index + 1, fragen.length, punkte);
        let versuche = 0, fertig = false;
        const meldung = el("div", { class: "meldung", "aria-live": "polite" });
        const weiterKnopf = el("button", { class: "knopf gross weiter versteckt", onclick: weiter }, "Weiter ➜");
        const antworten = Lernwelt.mischen([f.richtig, ...f.falsch]);
        const knoepfe = antworten.map(a => {
          const b = el("button", { class: "antwort" }, String(a));
          b.onclick = () => {
            if (fertig || b.disabled) return;
            if (a === f.richtig) {
              fertig = true;
              punkte += versuche === 0 ? 2 : 1;
              b.classList.add("richtig");
              Lernwelt.ton.richtig();
              meldung.replaceChildren("✅ " + Lernwelt.lob() + (f.erklaerung ? " " + f.erklaerung : ""));
              meldung.className = "meldung gut";
              knoepfe.forEach(k => (k.disabled = true));
              leiste.setze(index + 1, fragen.length, punkte);
              weiterKnopf.classList.remove("versteckt");
              weiterKnopf.focus();
            } else {
              versuche++;
              b.classList.add("falsch");
              b.disabled = true;
              Lernwelt.ton.falsch();
              if (versuche >= 2) {
                fertig = true;
                knoepfe.forEach(k => { k.disabled = true; if (k.textContent === String(f.richtig)) k.classList.add("loesung"); });
                meldung.replaceChildren("Die richtige Antwort ist: " + f.richtig + "." + (f.erklaerung ? " " + f.erklaerung : ""));
                meldung.className = "meldung schlecht";
                weiterKnopf.classList.remove("versteckt");
                weiterKnopf.focus();
              } else {
                meldung.replaceChildren("❌ " + Lernwelt.trost());
                meldung.className = "meldung schlecht";
              }
            }
          };
          return b;
        });
        const vorleseText = f.frage + " " + antworten.join(", oder ") + "?";
        box.replaceChildren(
          f.bildHtml ? el("div", { class: "quiz-bild", html: f.bildHtml }) : f.bild ? el("div", { class: "quiz-bild" }, f.bild) : null,
          el("h2", { class: "frage-text" }, f.frage, " ", Lernwelt.vorleseKnopf(vorleseText)),
          el("div", { class: "antworten" }, knoepfe),
          meldung, weiterKnopf);
      }

      function weiter() {
        index++;
        if (index >= fragen.length) {
          leiste.voll();
          Lernwelt.zeigeErgebnis(ziel, {
            thema, nr, punkte, max: fragen.length * 2,
            text: punkte + " von " + fragen.length * 2 + " Punkten",
            nochmal: () => Lernwelt.spielarten.quiz.starten(ziel, spiel, thema, nr),
          });
        } else zeige();
      }

      ziel.replaceChildren(leiste.knoten, box);
      zeige();
    },
  });
})();
