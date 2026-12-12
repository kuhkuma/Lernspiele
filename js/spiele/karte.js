// Zeichnet eine anklickbare SVG-Karte. Wird von "entdecken" und "kartenquiz" benutzt.
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  function svg(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    return e;
  }

  /**
   * Lernwelt.zeichneKarte(kartenId, { eintraege, markiert, beschriftungen, onKlick })
   * eintraege: Einträge einer Sammlung; Zuordnung über eintrag.karte || eintrag.id
   */
  Lernwelt.zeichneKarte = function (kartenId, opt) {
    const karte = Lernwelt.karten[kartenId];
    if (!karte) throw new Error("Karte '" + kartenId + "' nicht gefunden");
    const p = karte.proj;
    const projiziere = ([lat, lon]) => [(lon - p.lon0) * p.kx, (p.lat0 - lat) * p.ky];

    const nachId = {};
    (opt.eintraege || []).forEach(e => { nachId[e.karte || e.id] = e; });

    const wurzel = svg("svg", { viewBox: karte.viewBox, class: "karte-svg", role: "img", "aria-label": "Landkarte" });
    if (opt.meer) wurzel.appendChild(svg("rect", { x: -50, y: -50, width: "120%", height: "120%", class: "meer" }));

    const gebiete = {};
    const ebeneGebiete = svg("g", {});
    const ebenePunkte = svg("g", { class: "punkte-ebene" });
    const ebeneText = svg("g", { class: "text-ebene" });
    wurzel.append(ebeneGebiete, ebenePunkte, ebeneText);

    for (const form of karte.formen) {
      const eintrag = nachId[form.id];
      const klasse = eintrag ? "gebiet aktiv" : (opt.markiert || []).includes(form.id) ? "gebiet markiert" : "gebiet hintergrund";
      const pfad = svg("path", { d: form.d, class: klasse, "data-id": form.id });
      if (eintrag) {
        pfad.setAttribute("tabindex", "0");
        pfad.setAttribute("role", "button");
        pfad.setAttribute("aria-label", "Gebiet");
        gebiete[form.id] = pfad;
      }
      ebeneGebiete.appendChild(pfad);
    }

    // Größere Klickflächen für sehr kleine Gebiete (z. B. Bremen, Luxemburg)
    for (const e of opt.eintraege || []) {
      if (!e.kleinesZiel || !e.ort) continue;
      const [x, y] = projiziere(e.ort);
      const kreis = svg("circle", { cx: x, cy: y, r: 13, class: "klickhilfe", "data-id": e.karte || e.id });
      ebeneGebiete.appendChild(kreis);
    }

    (opt.beschriftungen || []).forEach(b => {
      const [x, y] = projiziere(b.ort);
      const t = svg("text", { x, y, class: "karten-text " + (b.klasse || "") });
      t.textContent = b.text;
      ebeneText.appendChild(t);
    });

    function idVon(ziel) {
      const k = ziel.closest && ziel.closest("[data-id]");
      return k && nachId[k.getAttribute("data-id")] ? k.getAttribute("data-id") : null;
    }
    wurzel.addEventListener("click", ev => {
      const id = idVon(ev.target);
      if (id && opt.onKlick) opt.onKlick(nachId[id], gebiete[id]);
    });
    wurzel.addEventListener("keydown", ev => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const id = idVon(ev.target);
      if (id && opt.onKlick) { ev.preventDefault(); opt.onKlick(nachId[id], gebiete[id]); }
    });

    return {
      knoten: wurzel,
      gebiet: id => gebiete[id],
      setzeKlasse(id, klasse, an = true) {
        const g = gebiete[id];
        if (g) g.classList.toggle(klasse, an);
      },
      entferneKlasseUeberall(klasse) {
        Object.values(gebiete).forEach(g => g.classList.remove(klasse));
      },
      // Punkt mit Beschriftung (z. B. Hauptstadt)
      punkt(ort, text, klasse = "") {
        if (!ort) return;
        const [x, y] = projiziere(ort);
        const g = svg("g", { class: "stadt " + klasse });
        g.appendChild(svg("circle", { cx: x, cy: y, r: 4.5 }));
        if (text) {
          const t = svg("text", { x: x + 7, y: y + 4 });
          t.textContent = text;
          g.appendChild(t);
        }
        ebenePunkte.appendChild(g);
        return g;
      },
      leerePunkte() { ebenePunkte.replaceChildren(); },
    };
  };
})();
