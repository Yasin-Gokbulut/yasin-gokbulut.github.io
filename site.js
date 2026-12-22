"use strict";
const NS = "http://www.w3.org/2000/svg";
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const el = (n, a = {}, p) => { const x = document.createElementNS(NS, n); for (const k in a) x.setAttribute(k, a[k]); if (p) p.append(x); return x; };

/* Accueil : les cables partent du switch, descendent au milieu et rejoignent chaque projet. */
const zone = document.getElementById("cablage");
if (zone) {
  const svg = zone.querySelector(".cables"), grille = zone.querySelector(".cartes");
  const cables = [];
  /* Le cable jaune continue du port libre jusqu'a la baie du bureau. */
  const arrivee = document.getElementById("arrivee"), suite = el("g", { class: "jaune" }, svg);
  const suites = [el("path", { class: "ombre" }, suite), el("path", { class: "gaine" }, suite)];
  for (let i = 0; i < 8; i++) {
    const g = el("g", i === 7 ? { class: "jaune" } : {}, svg);
    cables.push({
      i, g, ombre: el("path", { class: "ombre" }, g), gaine: el("path", { class: "gaine" }, g),
      fiche: el("rect", { rx: 3 }, g), bout: el("rect", { rx: 3 }, g), broches: el("path", { class: "broches" }, g),
      port: zone.querySelector(`.port[data-i="${i}"]`), carte: zone.querySelector(`.carte[data-i="${i}"]`), jeu: i === 7 ? 1 : 0
    });
  }
  const poser = () => {
    const z = zone.getBoundingClientRect(), gr = grille.getBoundingClientRect(), mobile = innerWidth <= 820;
    const pas = mobile ? 7 : 13, r = mobile ? 7 : 16, haut = gr.top - z.top - (mobile ? 62 : 76);
    svg.setAttribute("viewBox", `0 0 ${z.width} ${z.height}`);
    for (const c of cables) {
      const p = c.port.querySelector(".prise").getBoundingClientRect(), j = c.carte.querySelector(".jack").getBoundingClientRect();
      const rang = c.i >> 1, gauche = !mobile && c.i % 2 === 0;
      const couloir = mobile ? 6 + (7 - c.i) * pas : z.width / 2 + (gauche ? -1 : 1) * (pas / 2 + (3 - rang) * pas);
      const px = p.left - z.left + p.width / 2, lp = p.width * .5, hp = p.height * .62;
      const py = p.bottom - z.top - hp + 2 + c.jeu * (mobile ? 24 : 40);
      const jx = j.left - z.left + j.width / 2, jy = j.top - z.top + j.height / 2, s = gauche ? -1 : 1;
      const bas = py + hp, m = (bas + haut) / 2;
      const d = `M${px} ${bas - 4}C${px} ${m} ${couloir} ${m} ${couloir} ${haut}L${couloir} ${jy - r}Q${couloir} ${jy} ${couloir + s * r} ${jy}L${jx} ${jy}`;
      c.ombre.setAttribute("d", d); c.gaine.setAttribute("d", d);
      for (const [k, v] of Object.entries({ x: px - lp / 2, y: py, width: lp, height: hp })) c.fiche.setAttribute(k, v);
      const e = mobile ? 14 : 18;
      for (const [k, v] of Object.entries({ x: jx - e / 2, y: jy - e / 2, width: e, height: e })) c.bout.setAttribute(k, v);
      c.broches.setAttribute("d", [1, 2, 3, 4, 5].map(n => `M${px - lp / 2 + n * lp / 6} ${py}v${hp * .45}M${jx - e / 2 + n * e / 6} ${jy - e / 2}v${e * .45}`).join(""));
    }
  };
  const prolonger = () => {
    const z = zone.getBoundingClientRect(), l = cables[7].carte.getBoundingClientRect(), a = arrivee.getBoundingClientRect();
    const x = a.left - z.left, y0 = l.bottom - z.top, y1 = a.top - z.top + 2, x0 = Math.max(l.left - z.left + 30, Math.min(l.right - z.left - 30, x)), m = (y0 + y1) / 2;
    for (const p of suites) p.setAttribute("d", `M${x0} ${y0}C${x0} ${m} ${x} ${m} ${x} ${y1}`);
  };
  poser(); prolonger();
  new ResizeObserver(prolonger).observe(document.body);
  new ResizeObserver(poser).observe(zone);
  document.fonts.ready.then(poser);

  /* Une seule animation d'arrivee : les cables se deroulent. */
  if (!calme.matches) for (const c of cables) {
    const L = c.gaine.getTotalLength(), t = { duration: 500 + L * .7, delay: 200 + (c.i % 2 ? 7 - c.i : c.i) * 60, easing: "cubic-bezier(.4,0,.3,1)", fill: "backwards" };
    for (const p of [c.ombre, c.gaine]) p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], t);
    for (const p of [c.bout, c.broches]) p.animate([{ opacity: 0 }, { opacity: 0, offset: .97 }, { opacity: 1 }], t);
  }

  /* Au survol ou au clavier : le cable s'allume, un paquet le parcourt ; le port libre se branche. */
  const paquet = c => {
    if (calme.matches) return;
    const o = el("circle", { r: 5 }, c.g), t0 = performance.now();
    const pas = t => {
      const k = Math.min(1, (t - t0) / 650), q = c.gaine.getPointAtLength(c.gaine.getTotalLength() * k);
      o.setAttribute("cx", q.x); o.setAttribute("cy", q.y);
      k < 1 ? requestAnimationFrame(pas) : o.remove();
    };
    requestAnimationFrame(pas);
  };
  const brancher = (c, but) => {
    if (calme.matches) { c.jeu = but; return poser(); }
    const d0 = c.jeu, t0 = performance.now(), n = c.tour = (c.tour || 0) + 1;
    const pas = t => {
      if (n !== c.tour) return;
      const k = Math.min(1, (t - t0) / 220); c.jeu = d0 + (but - d0) * k * (2 - k); poser();
      if (k < 1) requestAnimationFrame(pas); else c.port.querySelector(".led").style.background = but ? "" : "#7FD6A0";
    };
    requestAnimationFrame(pas);
  };
  for (const c of cables) for (const x of [c.port, c.carte]) {
    const on = () => { for (const y of [c.g, c.port, c.carte]) y.classList.add("actif"); svg.append(c.g); c.i === 7 ? brancher(c, 0) : paquet(c); };
    const off = () => { if (c.i === 7 && document.getElementById("libre").open) return; for (const y of [c.g, c.port, c.carte]) y.classList.remove("actif"); if (c.i === 7) brancher(c, 1); };
    x.addEventListener("pointerenter", on); x.addEventListener("pointerleave", off);
    x.addEventListener("focusin", ev => ev.target.matches(":focus-visible") && on()); x.addEventListener("focusout", off);
  }

  /* Port libre : le cable se branche et une fenetre s'ouvre, sans quitter l'endroit de la page. */
  const fen = document.getElementById("libre"), c7 = cables[7];
  for (const a of [c7.port, c7.carte.querySelector("a")]) a.addEventListener("click", ev => {
    ev.preventDefault();
    for (const y of [c7.g, c7.port, c7.carte]) y.classList.add("actif");
    brancher(c7, 0);
    setTimeout(() => fen.showModal(), calme.matches ? 0 : 320);
  });
  fen.querySelector(".fermer").addEventListener("click", () => fen.close());
  fen.addEventListener("click", ev => { if (ev.target === fen) { const r = fen.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) fen.close(); } });
  fen.addEventListener("close", () => { for (const y of [c7.g, c7.port, c7.carte]) y.classList.remove("actif"); brancher(c7, 1); });

  /* Stage : chaque mission montre sa place dans le bureau. */
  const plan = document.querySelector(".plan"), missions = [...document.querySelectorAll(".missions li")];
  const viser = li => {
    for (const m of missions) m.classList.toggle("vu", m === li);
    plan.classList.toggle("vise", !!li);
    for (const g of plan.querySelectorAll("g[data-k]")) g.classList.toggle("vu", !!li && (g.dataset.k === li.dataset.k || (li.dataset.k === "wifi" && g.dataset.k === "baie")));
  };
  for (const m of missions) { m.addEventListener("pointerenter", () => viser(m)); m.addEventListener("pointerleave", () => viser(null)); }
}

/* Fiche 5G : les 20 mesures, avec et sans priorite. Les valeurs viennent du tableau de la page. */
const mesure = document.getElementById("mesure");
if (mesure) {
  const lignes = [...mesure.querySelectorAll("tbody tr")].map(tr => [...tr.cells].slice(1).map(c => parseFloat(c.textContent.replace(",", "."))));
  const med = s => { const a = lignes.map(l => l[s]).sort((x, y) => x - y); return (a[9] + a[10]) / 2; };
  const S = [{ nom: "Sans priorité", coul: "#D97A28" }, { nom: "Avec priorité", coul: "#3D8FD1" }];
  const boite = mesure.querySelector(".trace"), btn = document.getElementById("bascule");
  const bulle = document.createElement("div"); bulle.className = "bulle"; bulle.hidden = true;
  btn.hidden = false;
  let actif = 0, k = 0, anim = 0;
  const fr = (v, n) => v.toLocaleString("fr-FR", { maximumFractionDigits: n, minimumFractionDigits: n });
  const tracer = () => {
    const W = boite.clientWidth || 640, H = 270, g = 34, dr = 12, h = 28, b = 34;
    const X = i => g + i * (W - g - dr) / 19, Y = v => h + (60 - v) * (H - h - b) / 60;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": "mtitre" });
    for (const v of [0, 20, 40, 60]) { el("line", { x1: g, x2: W - dr, y1: Y(v), y2: Y(v), stroke: v ? "#3B5F8A" : "#8FA6C2" }, svg); el("text", { x: g - 8, y: Y(v) + 5, "text-anchor": "end" }, svg).textContent = v; }
    for (const i of [0, 4, 9, 14, 19]) el("text", { x: X(i), y: H - 10, "text-anchor": "middle" }, svg).textContent = i + 1;
    const ligne = (val, coul, op) => { el("path", { d: "M" + lignes.map((l, i) => `${X(i)} ${Y(val(l))}`).join("L"), fill: "none", stroke: coul, "stroke-width": 2, "stroke-linejoin": "round", opacity: op }, svg); if (op === 1) lignes.forEach((l, i) => el("circle", { cx: X(i), cy: Y(val(l)), r: 4, fill: coul, stroke: "#1D3A5F", "stroke-width": 1.5 }, svg)); };
    if (k > 0) ligne(l => l[0], S[0].coul, .55);
    ligne(l => l[0] + (l[1] - l[0]) * k, k < .5 ? S[0].coul : S[1].coul, 1);
    const etiq = (s, y) => { const t = el("text", { x: g + 6, y, class: "val" }, svg); t.textContent = `${S[s].nom} : médiane ${fr(med(s), 1)} ms`; };
    if (k === 0) etiq(0, Y(36)); else if (k === 1) { etiq(0, Y(36)); etiq(1, Y(1) - 16); }
    const vise = el("line", { y1: h, y2: H - b, stroke: "#C9D6E6", "stroke-dasharray": "3 3", visibility: "hidden" }, svg);
    svg.addEventListener("pointermove", ev => {
      const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(19, Math.round(((ev.clientX - r.left) * W / r.width - g) / ((W - g - dr) / 19))));
      vise.setAttribute("x1", X(i)); vise.setAttribute("x2", X(i)); vise.setAttribute("visibility", "visible");
      bulle.hidden = false; bulle.textContent = `Ping ${i + 1} : ${fr(lignes[i][actif], actif ? 2 : 1)} ms`;
      bulle.style.left = Math.max(0, Math.min(W - bulle.offsetWidth, X(i) - bulle.offsetWidth / 2)) + "px";
    });
    svg.addEventListener("pointerleave", () => { bulle.hidden = true; vise.setAttribute("visibility", "hidden"); });
    boite.replaceChildren(svg, bulle);
  };
  btn.addEventListener("click", () => {
    actif = 1 - actif; btn.setAttribute("aria-checked", String(!!actif)); cancelAnimationFrame(anim);
    if (calme.matches) { k = actif; return tracer(); }
    const d0 = k, t0 = performance.now();
    const pas = t => { const u = Math.min(1, (t - t0) / 600); k = u === 1 ? actif : d0 + (actif - d0) * (1 - (1 - u) ** 3); tracer(); if (u < 1) anim = requestAnimationFrame(pas); };
    anim = requestAnimationFrame(pas);
  });
  tracer();
  let l0 = boite.clientWidth; new ResizeObserver(() => { if (boite.clientWidth !== l0) { l0 = boite.clientWidth; tracer(); } }).observe(boite);
}

/* Fiche fibre : le signal du message 01011010. Frequences ralenties pour rester lisibles, rapport 1 a 5 conserve. */
const bits = document.getElementById("bits");
if (bits) {
  const W = 720, lb = W / 8, svg = el("svg", { viewBox: `0 0 ${W} 110`, "aria-hidden": "true" }, bits);
  let d = "M0 90";
  [..."01011010"].forEach((v, n) => {
    const c = v === "1" ? 10 : 2, l = lb / c / 2;
    for (let i = 0; i < c; i++) { const x = n * lb + i * 2 * l; d += `V40H${x + l}V90H${x + 2 * l}`; }
    const t = el("text", { x: n * lb + lb / 2, y: 24, "text-anchor": "middle" }, svg); t.textContent = v; t.style.fontSize = "22px"; t.style.fontWeight = 700;
    if (n) el("line", { x1: n * lb, x2: n * lb, y1: 8, y2: 100, stroke: "#3B5F8A" }, svg);
  });
  el("path", { d, fill: "none", stroke: "#5AA9E6", "stroke-width": 2.5 }, svg);
}
