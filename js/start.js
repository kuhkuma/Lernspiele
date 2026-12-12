// Seiten der Lernwelt: Startseite, Themenseite, Spiel, "Neues Thema wünschen".
(function () {
  "use strict";
  const { el, daten } = Lernwelt;
  const app = document.getElementById("app");

  // ---------- Kopfzeile ----------
  const tonKnopf = document.getElementById("ton-knopf");
  const nameKnopf = document.getElementById("name-knopf");
  function kopfAktualisieren() {
    tonKnopf.textContent = daten.ton ? "🔊" : "🔇";
    nameKnopf.textContent = daten.spieler ? "👤 " + daten.spieler : "👤 Name";
    Lernwelt.zeigeSterneGesamt();
  }
  tonKnopf.onclick = () => { Lernwelt.tonUmschalten(); kopfAktualisieren(); Lernwelt.ton.klick(); };
  // Eigener Dialog statt prompt() (prompt ist in manchen Umgebungen gesperrt)
  nameKnopf.onclick = () => {
    if (document.querySelector(".dialog-hintergrund")) return;
    const eingabe = el("input", { type: "text", maxlength: 20, value: daten.spieler || "", "aria-label": "Dein Name" });
    const schliessen = () => hg.remove();
    const form = el("form", { class: "dialog karte-box", role: "dialog", "aria-label": "Name ändern" },
      el("h2", {}, "Wie heißt du?"), eingabe,
      el("div", { class: "knopf-reihe" },
        el("button", { class: "knopf", type: "submit" }, "Speichern"),
        el("button", { class: "knopf zweit", type: "button", onclick: schliessen }, "Abbrechen")));
    form.onsubmit = e => {
      e.preventDefault();
      daten.spieler = eingabe.value.trim().slice(0, 20);
      Lernwelt.speichern(); kopfAktualisieren(); schliessen(); seiteZeigen();
    };
    const hg = el("div", { class: "dialog-hintergrund", onclick: e => { if (e.target === hg) schliessen(); } }, form);
    document.body.appendChild(hg);
    eingabe.focus(); eingabe.select();
  };

  // ---------- Startseite ----------
  function startseite() {
    const name = daten.spieler;
    const kacheln = Lernwelt.themenListe.map(id => Lernwelt.themen[id]).filter(Boolean).map(t => {
      const sterne = t.spiele.reduce((s, _, i) => s + Lernwelt.ergebnis(t.id, i).sterne, 0);
      const max = t.spiele.length * 3;
      return el("a", { class: "thema-kachel", href: "#thema-" + t.id, style: "--farbe:" + (t.farbe || "#4f7cff") },
        el("span", { class: "thema-emoji" }, t.emoji || "📚"),
        el("span", { class: "thema-titel" }, t.titel),
        el("span", { class: "thema-text" }, t.beschreibung || ""),
        el("span", { class: "thema-fortschritt" },
          el("span", { class: "mini-balken" }, el("span", { style: "width:" + Math.round((sterne / max) * 100) + "%" })),
          "⭐ " + sterne + " / " + max));
    });
    kacheln.push(el("a", { class: "thema-kachel neu", href: "#neues-thema" },
      el("span", { class: "thema-emoji" }, "✨"),
      el("span", { class: "thema-titel" }, "Neues Thema"),
      el("span", { class: "thema-text" }, "Was möchtest du als Nächstes lernen? Wünsch dir ein Thema!")));

    const begruessung = name ? "Hallo " + name + "! 👋" : "Hallo! 👋";
    app.replaceChildren(
      el("section", { class: "willkommen" },
        el("h1", {}, begruessung, " ", Lernwelt.vorleseKnopf(begruessung + " Was möchtest du heute lernen?")),
        el("p", {}, "Was möchtest du heute lernen?"),
        name ? null : namensFeld()),
      el("section", { class: "thema-gitter" }, kacheln));
  }

  function namensFeld() {
    const eingabe = el("input", { type: "text", maxlength: 20, placeholder: "Dein Name", "aria-label": "Dein Name", value: "Juna" });
    const form = el("form", { class: "namens-form" },
      el("label", {}, "Wie heißt du? "), eingabe, el("button", { class: "knopf", type: "submit" }, "Los geht's!"));
    form.onsubmit = e => {
      e.preventDefault();
      daten.spieler = eingabe.value.trim().slice(0, 20);
      Lernwelt.speichern(); kopfAktualisieren(); startseite();
    };
    return form;
  }

  // ---------- Themenseite ----------
  async function themenseite(thema) {
    await Lernwelt.ladeThemaDateien(thema);
    const karten = thema.spiele.map((s, i) => {
      const art = Lernwelt.spielarten[s.typ];
      const erg = Lernwelt.ergebnis(thema.id, i);
      return el("a", { class: "spiel-kachel", href: "#thema-" + thema.id + "-spiel-" + i },
        el("span", { class: "spiel-symbol" }, s.symbol || (art ? art.symbol : "🎲")),
        el("span", { class: "spiel-infos" },
          el("span", { class: "spiel-titel" }, s.titel),
          el("span", { class: "spiel-art" }, s.beschreibung || (art ? art.name : s.typ))),
        el("span", { class: "spiel-sterne", "aria-label": erg.sterne + " von 3 Sternen" }, Lernwelt.sterneText(erg.sterne)));
    });
    const gruppen = [];
    let aktuell = null;
    thema.spiele.forEach((s, i) => {
      if (s.gruppe && (!aktuell || aktuell.name !== s.gruppe)) {
        aktuell = { name: s.gruppe, karten: [] };
        gruppen.push(aktuell);
      } else if (!aktuell) {
        aktuell = { name: null, karten: [] };
        gruppen.push(aktuell);
      }
      aktuell.karten.push(karten[i]);
    });
    app.replaceChildren(
      el("a", { class: "zurueck", href: "#start" }, "⬅ Alle Themen"),
      el("section", { class: "thema-kopf", style: "--farbe:" + (thema.farbe || "#4f7cff") },
        el("span", { class: "thema-emoji gross" }, thema.emoji || "📚"),
        el("div", {}, el("h1", {}, thema.titel), el("p", {}, thema.beschreibung || ""))),
      ...gruppen.map(g => el("section", { class: "spiel-gruppe" },
        g.name ? el("h2", {}, g.name) : null,
        el("div", { class: "spiel-liste" }, g.karten))));
  }

  // ---------- Spiel ----------
  async function spielseite(thema, nr) {
    await Lernwelt.ladeThemaDateien(thema);
    const spiel = thema.spiele[nr];
    const art = spiel && Lernwelt.spielarten[spiel.typ];
    const bereich = el("div", { class: "spiel-bereich" });
    app.replaceChildren(el("a", { class: "zurueck", href: "#thema-" + thema.id }, "⬅ " + thema.titel), bereich);
    if (!art) { bereich.append(el("p", {}, "Dieses Spiel gibt es (noch) nicht.")); return; }
    art.starten(bereich, spiel, thema, nr);
  }

  // ---------- Neues Thema wünschen ----------
  function neuesThema() {
    const eingabe = el("input", { type: "text", maxlength: 80, placeholder: "z. B. Planeten, Dinosaurier, Einmaleins …", "aria-label": "Thema" });
    const ausgabe = el("div", { class: "wunsch-ausgabe" });
    const liste = el("ul", { class: "wunsch-liste" });

    function zeigeListe() {
      liste.replaceChildren(...daten.wuensche.map((w, i) => el("li", {}, "✨ " + w + " ",
        el("button", { class: "mini-knopf", title: "Entfernen", onclick: () => { daten.wuensche.splice(i, 1); Lernwelt.speichern(); zeigeListe(); } }, "✖"))));
    }
    function auftrag(thema) {
      return "Erstelle in der Lernwelt (Repository Lernspiele) ein neues Thema: \"" + thema + "\". " +
        "Zielgruppe: " + (daten.spieler || "mein Kind") + ", Grundschulalter. " +
        "Halte dich an die Anleitung in THEMEN-ANLEITUNG.md (Entdecken, Quiz, Memory und – wenn sinnvoll – Karten-Quiz).";
    }
    const form = el("form", { class: "wunsch-form" }, eingabe, el("button", { class: "knopf", type: "submit" }, "Wünschen ✨"));
    form.onsubmit = async e => {
      e.preventDefault();
      const t = eingabe.value.trim();
      if (!t) return;
      if (!daten.wuensche.includes(t)) daten.wuensche.push(t);
      Lernwelt.speichern(); zeigeListe();
      const text = auftrag(t);
      const feld = el("textarea", { readonly: true, rows: 4 }, text);
      const kopieren = el("button", { class: "knopf" }, "📋 Auftrag kopieren");
      kopieren.onclick = async () => {
        try { await navigator.clipboard.writeText(text); kopieren.textContent = "✅ Kopiert!"; }
        catch (err) { feld.select(); document.execCommand("copy"); kopieren.textContent = "✅ Kopiert!"; }
      };
      ausgabe.replaceChildren(
        el("p", {}, "Super Idee! 🎉 Gib diesen Auftrag an Claude – dann wird daraus ein neues Lernspiel:"),
        feld, kopieren);
      Lernwelt.ton.richtig();
    };
    app.replaceChildren(
      el("a", { class: "zurueck", href: "#start" }, "⬅ Alle Themen"),
      el("section", { class: "karte-box neues-thema" },
        el("h1", {}, "✨ Neues Thema wünschen"),
        el("p", {}, "Was möchtest du lernen? Schreib ein Thema auf. Ein Erwachsener gibt den Wunsch dann an Claude weiter, und Claude baut daraus neue Spiele."),
        form, ausgabe,
        el("h2", {}, "Deine Wunschliste"), liste));
    zeigeListe();
    eingabe.focus();
  }

  // ---------- Router ----------
  async function seiteZeigen() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    // Adressen: #start, #neues-thema, #thema-<id>, #thema-<id>-spiel-<nr>
    const hash = location.hash.replace(/^#/, "");
    const treffer = hash.match(/^thema-([a-z0-9]+)(?:-spiel-(\d+))?$/);
    window.scrollTo(0, 0);
    try {
      if (treffer && Lernwelt.themen[treffer[1]]) {
        const thema = Lernwelt.themen[treffer[1]];
        document.title = thema.titel + " – Lernwelt";
        if (treffer[2] !== undefined) await spielseite(thema, Number(treffer[2]));
        else await themenseite(thema);
      } else if (hash === "neues-thema") {
        document.title = "Neues Thema – Lernwelt";
        neuesThema();
      } else {
        document.title = "Lernwelt";
        startseite();
      }
    } catch (fehler) {
      console.error(fehler);
      app.replaceChildren(el("div", { class: "karte-box" }, el("h2", {}, "Hoppla! 🙈"), el("p", {}, "Da ist etwas schiefgegangen: " + fehler.message), el("a", { class: "knopf", href: "#start" }, "Zur Startseite")));
    }
    app.focus({ preventScroll: true });
  }

  window.addEventListener("hashchange", seiteZeigen);

  // Themen laden, dann starten
  kopfAktualisieren();
  Promise.all(Lernwelt.themenListe.map(id => Lernwelt.ladeSkript("themen/" + id + "/thema.js").catch(e => console.error(e))))
    .then(seiteZeigen);
})();
