"use strict";
/* The Discourse page: hemicycle on top, debates on the left, speeches and breakdowns in tabs.
   Uses the helpers of app.js (esc, num, day, get, lang, main...), which is loaded after this file. */
const D = {
  en: { h1:"How the Assembly speaks", alldebates:"All debates", alltab:"Speeches", more:"Show more debates", less:"Show fewer", legend:"Wedge size: number of speeches. Colour: average tone. Ministers count in the middle figure but have no wedge.", pick:"Choose a debate to see its deputies.", badge:"Experimental v0.01", how:"How it is measured",
    lead:"Every speech in the French National Assembly since July 2024 gets a value from −1 to +1, sentence by sentence, in French. It describes the wording, not the speaker's stance: a speech about a war reads negative even when it calls for help.",
    band:{ negative:"Negative", neutral:"Neutral", positive:"Positive" }, all:"All tones", search:"What debate are you interested in?", nomatch:"No debate matches that", clear:"Clear debate", anytime:"Any time", from:"From", to:"To", apply:"Apply",
    sort:{ newest:"Newest first", oldest:"Oldest first", most_negative:"Most negative first", most_positive:"Most positive first", most_attacks:"Most attacks first" }, attack:"Clear attack on somebody", attacks1:"1 clear attack", attacksn:"{n} clear attacks", anote:"Red underline: a clear attack on a person, a group or the government itself. Milder ones are often missed.", sortby:"Sort by",
    topics:"Debates", tiles:"Tiles", list:"List", size:"· tile size = number of speeches", hide:"Hide", show:"Show", tilesnote:"The {shown} debates with most speeches. Switch to List for all {total}, or search. Click a tile to choose it.",
    listnote:"Average tone of the speeches in a debate. Debates with fewer than 30 scored speeches are not shown.", about:"About these numbers", empty:"No debate has enough scored speeches in this period.",
    coverage:"The name of a debate is the Assembly's own. Debates left out of tiles and list for having fewer than 30 speeches in this period: {hidden}; search still finds them. The committee on a card is the one in charge of the bill debated, known for {com} of {all} speeches.",
    on:"speeches on", count:"scored speeches", one:"speech", many:"speeches", to_:"{low} to {high}", open:"Break down", close:"Hide breakdown", panel:"Breakdown", expand:"Expand to full width", shrink:"Back to the side panel", shut:"Close the breakdown",
    tabs:{ sides:"Sides", groups:"Groups", people:"Deputies", time:"Over time" }, timeh:"Average tone by month", month:"Month", astable:"Show as a table", timenote:"Only months with at least 30 speeches from that side are drawn; the line breaks where months are missing (recess). The scale stops at −0.6 and +0.2 unless a value lies outside.", timefew:"Too few speeches to draw a line: a side needs at least 30 speeches in each of two months.", facet:{ side:"Sides", group:"Groups", person:"Speakers" }, and:"and", clearall:"Clear all filters", remove:"Remove {v} from the filters",
    side:{ opposition:"Opposition", majority:"Government side", government:"Ministers", unaligned:"No declared side" }, gov:"Government", nogroup:"No group",
    centre:"all speeches in this debate", centref:"{n} with these filters", hintgroup:"Click a group to see its speeches.", hintside:"Click a side to see its speeches.", hintperson:"Click a person to see their speeches.",
    groupsfoot:"Group on the day of the speech, in seating order from left to right; the list goes most speeches first, never ranked by tone. Ministers have no seat in the chamber, so they are only in the list. Groups under 30 speeches are shown but too small to rely on.",
    sidesfoot:"Opposition or government side is what each group declared to the Assembly on that day; ministers are on their own. Opposing a text takes more negative words than defending it, so a gap between the sides is expected and says nothing about who is right.",
    hemi:"Political groups in seating order, each sized by its speeches and coloured by their average tone", few:"Fewer than 30 speeches: too few to rely on",
    peoplenote:"The opposition speaks more negatively than the government side in about nine debates out of ten, so these lists partly show which side somebody sits on. Each person's side is given.", neg:"Most negative wording", pos:"Most positive wording",
    peoplefoot:"Each value is the average tone of one person's speeches in this debate. Only people with at least 5 speeches in it are listed ({listed}); {below} spoke fewer times.", peoplenone:"Nobody has 5 or more speeches here yet.",
    peopleabout:"Each value is the average wording of one person's speeches in this debate. It describes words, not the person, and has not yet been checked against human ratings.", rowsabout:"Average with its 95 % interval. A row describes the wording of the speeches, not a position on the subject: a debate about crime reads as negative whatever is said about it.",
    per:"Tone per sentence", unper:"Hide tone per sentence", loading:"Loading sentences...", error:"The sentences could not be loaded.", snote:"The stronger the highlight, the further the sentence is from neutral: red for negative, blue for positive. Hover or tap a sentence for its value. The value of the speech is the mean of these.",
    model:"Model classla/xlm-r-parlasent, scorer version 0.2.0", read:"Read in the transcript", shares:"{n} of sentences negative, {p} positive", spread:"{n} negative, {u} neutral, {p} positive", none:"No scored speech matches these filters.", reset:"Reset filters", untitled:"Untitled debate", committee:"Committee", permalink:"Link to this speech", copy:"Copy link", copied:"Copied", quote:"Sentence by sentence", before:"Previous speech in this debate", after:"Next speech in this debate", debate:"All speeches in this debate", gone:"This speech is not in the data. It may be shorter than 50 words, or by the person chairing the sitting." },
  fr: { h1:"Comment parle l’Assemblée", alldebates:"Tous les débats", alltab:"Discours", more:"Afficher plus de débats", less:"Afficher moins", legend:"Taille : nombre de discours. Couleur : ton moyen. Les ministres comptent dans le chiffre central mais n’ont pas de part.", pick:"Choisissez un débat pour voir ses députés.", badge:"Expérimental v0.01", how:"Comment c’est mesuré",
    lead:"Chaque discours à l’Assemblée nationale depuis juillet 2024 reçoit une valeur de −1 à +1, phrase par phrase, en français. Elle décrit les mots employés, pas la position de la personne : un discours sur une guerre paraît négatif même s’il appelle à l’aide.",
    band:{ negative:"Négatif", neutral:"Neutre", positive:"Positif" }, all:"Tous les tons", search:"Quel débat vous intéresse ?", nomatch:"Aucun débat ne correspond", clear:"Effacer le débat", anytime:"Toutes les dates", from:"Du", to:"Au", apply:"Appliquer",
    sort:{ newest:"Plus récents d’abord", oldest:"Plus anciens d’abord", most_negative:"Plus négatifs d’abord", most_positive:"Plus positifs d’abord", most_attacks:"Plus d’attaques d’abord" }, attack:"Attaque nette contre quelqu’un", attacks1:"1 attaque nette", attacksn:"{n} attaques nettes", anote:"Soulignement rouge : une attaque nette contre une personne, un groupe ou le gouvernement lui-même. Les plus légères échappent souvent à la mesure.", sortby:"Trier par",
    topics:"Débats", tiles:"Tuiles", list:"Liste", size:"· taille = nombre de discours", hide:"Masquer", show:"Afficher", tilesnote:"Les {shown} débats comptant le plus de discours. Passez à la liste pour voir les {total}, ou cherchez. Cliquez sur une tuile pour la choisir.",
    listnote:"Ton moyen des discours d’un débat. Les débats comptant moins de 30 discours ne sont pas affichés.", about:"À propos de ces chiffres", empty:"Aucun débat n’a assez de discours sur cette période.",
    coverage:"Le nom d’un débat est celui de l’Assemblée. Débats absents des tuiles et de la liste car comptant moins de 30 discours sur la période : {hidden} ; la recherche les trouve quand même. La commission indiquée sur une fiche est celle saisie au fond, connue pour {com} discours sur {all}.",
    on:"discours sur", count:"discours avec une valeur", one:"discours", many:"discours", to_:"{low} à {high}", open:"Détailler", close:"Masquer la répartition", panel:"Répartition", expand:"Agrandir sur toute la largeur", shrink:"Revenir au panneau latéral", shut:"Fermer la répartition",
    tabs:{ sides:"Camps", groups:"Groupes", people:"Députés", time:"Dans le temps" }, timeh:"Ton moyen par mois", month:"Mois", astable:"Afficher en tableau", timenote:"Seuls les mois comptant au moins 30 discours de ce camp sont tracés ; la ligne s’interrompt quand des mois manquent (hors session). L’échelle va de −0,6 à +0,2, sauf si une valeur en sort.", timefew:"Trop peu de discours pour tracer une ligne : il faut au moins 30 discours d’un camp dans chacun de deux mois.", facet:{ side:"Camps", group:"Groupes", person:"Orateurs" }, and:"et", clearall:"Effacer tous les filtres", remove:"Retirer {v} des filtres",
    side:{ opposition:"Opposition", majority:"Camp du gouvernement", government:"Ministres", unaligned:"Sans camp déclaré" }, gov:"Gouvernement", nogroup:"Sans groupe",
    centre:"tous les discours de ce débat", centref:"{n} avec ces filtres", hintgroup:"Cliquez sur un groupe pour voir ses discours.", hintside:"Cliquez sur un camp pour voir ses discours.", hintperson:"Cliquez sur une personne pour voir ses discours.",
    groupsfoot:"Groupe au jour du discours, dans l’ordre des sièges de gauche à droite ; la liste va du plus au moins de discours, jamais classée par ton. Les ministres n’ont pas de siège dans l’hémicycle : ils ne figurent que dans la liste. Les groupes de moins de 30 discours sont affichés mais trop petits pour être fiables.",
    sidesfoot:"Opposition ou camp du gouvernement : ce que chaque groupe a déclaré à l’Assemblée, à cette date ; les ministres sont à part. S’opposer à un texte demande des mots plus négatifs que le défendre : un écart entre les camps est attendu et ne dit pas qui a raison.",
    hemi:"Groupes politiques dans l’ordre des sièges, chacun dimensionné selon ses discours et coloré selon leur ton moyen", few:"Moins de 30 discours : trop peu pour être fiable",
    peoplenote:"L’opposition parle plus négativement que le camp du gouvernement dans environ neuf débats sur dix : ces listes montrent donc en partie dans quel camp siège une personne. Le camp de chacun est indiqué.", neg:"Mots les plus négatifs", pos:"Mots les plus positifs",
    peoplefoot:"Chaque valeur est le ton moyen des discours d’une personne dans ce débat. Seules les personnes comptant au moins 5 discours figurent ici ({listed}) ; {below} se sont exprimées moins souvent.", peoplenone:"Personne n’a encore 5 discours ou plus ici.",
    peopleabout:"Chaque valeur est la moyenne des mots employés par une personne dans ce débat. Elle décrit des mots, pas la personne, et n’a pas encore été comparée à des évaluations humaines.", rowsabout:"Moyenne avec son intervalle à 95 %. Une ligne décrit les mots employés, pas une position sur le sujet : un débat sur la criminalité paraît négatif quoi qu’on en dise.",
    per:"Ton par phrase", unper:"Masquer le ton par phrase", loading:"Chargement des phrases...", error:"Les phrases n’ont pas pu être chargées.", snote:"Plus le surlignage est intense, plus la phrase s’éloigne du neutre : rouge pour négatif, bleu pour positif. Survolez ou touchez une phrase pour voir sa valeur. La valeur du discours est la moyenne de ces valeurs.",
    model:"Modèle classla/xlm-r-parlasent, version de la notation 0.2.0", read:"Lire dans le compte rendu", shares:"{n} des phrases négatives, {p} positives", spread:"{n} négatifs, {u} neutres, {p} positifs", none:"Aucun discours ne correspond à ces filtres.", reset:"Réinitialiser les filtres", untitled:"Débat sans titre", committee:"Commission", permalink:"Lien vers ce discours", copy:"Copier le lien", copied:"Copié", quote:"Phrase par phrase", before:"Discours précédent dans ce débat", after:"Discours suivant dans ce débat", debate:"Tous les discours de ce débat", gone:"Ce discours ne figure pas dans les données. Il compte peut-être moins de 50 mots, ou vient de la présidence de séance." },
};
const d_ = (key) => D[lang][key];
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const MIN_ROW = 30, MIN_PERSON = 5, PEOPLE_LIST = 5, FEED = 10;

/* ---- values and colours: lib/tone.ts ---- */
const bandOf = (score) => score <= -0.3 ? "negative" : score >= 0.3 ? "positive" : "neutral";
/** Two decimals and a sign. Rounded, but never past a band's edge: −0.2976 is neutral and reads −0.29. */
function toneValue(score) {
  let shown = Math.round(Math.abs(score) * 100) / 100;
  if (Math.abs(score) < 0.3 && shown >= 0.3) shown = 0.29;
  return `${shown === 0 ? "" : score < 0 ? "−" : "+"}${shown.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
const share = (part) => part.toLocaleString(lang, { style: "percent", maximumFractionDigits: 0 });
const STOPS = [[-0.6, [0xd9, 0x57, 0x6a]], [-0.3, [0xf3, 0xb3, 0xbb]], [0, [0xef, 0xf0, 0xf3]], [0.3, [0xb0, 0xcb, 0xf3]], [0.6, [0x4f, 0x83, 0xd6]]];
function toneRgb(score) {
  const value = Math.max(-0.6, Math.min(0.6, score)), up = Math.max(1, STOPS.findIndex(([at]) => value <= at)), [hi, top] = STOPS[up], [lo, low] = STOPS[up - 1];
  return low.map((channel, i) => Math.round(channel + (top[i] - channel) * (value - lo) / (hi - lo)));
}
const toneColor = (score) => `rgb(${toneRgb(score).join(" ")})`;
const toneIsDark = (score) => { const [r, g, b] = toneRgb(score).map((x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.26; };
const chip = (score) => `<span class="dsc-chip dsc-${bandOf(score)}">${d_("band")[bandOf(score)]}<span class="dsc-chip-score">${toneValue(score)}</span></span>`;
const range = (s) => fill(d_("to_"), { low: toneValue(s.low), high: toneValue(s.high) });
const interval = (s) => s.n > 1 ? `<span class="dsc-interval">${range(s)}</span>` : "";
const bar = (neg, pos) => `<span class="dsc-bar" aria-hidden="true"><span class="dsc-negative" style="flex-grow:${neg}"></span><span class="dsc-neutral" style="flex-grow:${Math.max(0, 1 - neg - pos)}"></span><span class="dsc-positive" style="flex-grow:${pos}"></span></span>`;
const speeches_ = (n) => `${num(n)} ${d_(n === 1 ? "one" : "many")}`;
const tip = (data) => `data-tip="${esc(JSON.stringify(data))}"`;
const initials = (name) => name.split(/[\s-]+/).filter((part) => /^\p{Lu}/u.test(part)).map((part) => part[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("");
/** A portrait when there is a free one, else the initials. The name is always written next to it. */
const face = (name, color, big = "", src = "") => src
  ? `<span class="${big || "dsc-card-face"} face" style="--g:${esc(color)}"><img src="img/${esc(src)}" alt="" loading="lazy"${M.frames?.[src] ? ` style="position:absolute;height:auto;max-width:none;width:${M.frames[src][0]}%;left:-${M.frames[src][1]}%;top:-${M.frames[src][2]}%"` : ""}></span>`
  : `<span class="${big || "dsc-card-face"} face" style="--g:${esc(color)}" aria-hidden="true">${esc(initials(name))}</span>`;
/** The logo of the party a group is named after, else a badge with its code. The name is always written next to it. */
const logo = (src, code = "", color = "", size = "") => src ? `<span class="logo ${size}"><img src="img/${esc(src)}" alt="" loading="lazy"></span>` : code ? `<span class="logo none ${size}" style="--g:${esc(color)}" aria-hidden="true">${esc(code)}</span>` : "";

/** Mean, 95 % interval and the spread over the three bands: core/tone_summary.py. */
function summary(rows) {
  const n = rows.length; let sum = 0, squares = 0, neg = 0, pos = 0;
  for (const row of rows) { sum += row.score; if (row.score <= -0.3) neg++; else if (row.score >= 0.3) pos++; }
  const mean = sum / n;
  for (const row of rows) squares += (row.score - mean) ** 2;
  const half = n > 1 ? 1.96 * Math.sqrt(squares / (n - 1) / n) : 0;
  return { n, mean, low: Math.max(-1, mean - half), high: Math.min(1, mean + half), neg: neg / n, pos: pos / n };
}
function grouped(rows, key) {
  const found = new Map();
  for (const row of rows) { const value = key(row); if (found.has(value)) found.get(value).push(row); else found.set(value, [row]); }
  return [...found].map(([value, own]) => ({ key: value, ...summary(own) })).sort((a, b) => b.n - a.n);
}

/* ---- the sentences of a speech: tone-sentences.tsx ---- */
const strength = (score) => Math.max(0, 0.2 + (Math.min(1, Math.abs(score)) - 0.3) * (0.4 / 0.69));
const sentenceFlow = (list) => `<p class="dsc-sentence-flow" lang="fr">${list.map(([score, text, attack]) => `<span class="dsc-sentence ${score < 0 ? "dsc-negative" : "dsc-positive"}${attack ? " dsc-attack" : ""}" tabindex="0" data-value="${toneValue(score)}${attack ? ` · ${d_("attack")}` : ""}" style="--dsc-strength:${strength(score).toFixed(3)}">${esc(text)}<span class="sr-only"> (${d_("band")[bandOf(score)]} ${toneValue(score)}${attack ? `, ${d_("attack")}` : ""})</span></span>`).join(" ")}</p>
  ${list.some((one) => one[2]) ? `<p class="dsc-sentences-note">${d_("anote")}</p>` : ""}  <p class="dsc-sentences-note">${d_("snote")}</p><p class="dsc-sentences-note">${d_("model")}</p>`;
const LINES = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const toggle = (id) => `<div class="dsc-sentences"><div class="dsc-sentences-bar"><button class="dsc-toggle" type="button" aria-expanded="false" aria-controls="said-${id}" data-said="${id}">${LINES}<span>${d_("per")}</span></button></div><div id="said-${id}" hidden></div></div>`;
/** Opens and closes the sentences of the cards inside `box`; `load(id)` gives `{list, link}`. */
function wireSentences(box, load) {
  box.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-said]");
    if (!button) return;
    const target = document.getElementById(button.getAttribute("aria-controls")), open = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", open); button.querySelector("span").textContent = d_(open ? "unper" : "per"); target.hidden = !open;
    if (!open || target.dataset.done) return;
    target.innerHTML = `<p role="status">${d_("loading")}</p>`;
    try { const { list, link: more } = await load(button.dataset.said); target.innerHTML = sentenceFlow(list) + (more ? `<p class="dsc-sentences-note">${more}</p>` : ""); target.dataset.done = "1"; }
    catch (error) { console.error(error); target.innerHTML = `<p role="alert">${d_("error")}</p>`; }
  });
}

/** One speech: discourse-card.tsx. */
function speechCard({ id, name, photo = "", href, color, meta, title, titleHref, score, neg, pos, tags = "", attacks = 0, permalink = "" }) {
  const shares = fill(d_("shares"), { n: share(neg), p: share(pos) });
  return `<article class="cmp-card dsc-card"><header class="dsc-card-who">${face(name, color, "", photo)}<div class="dsc-card-id">${href ? `<a class="dsc-card-name" href="${href}">${esc(name)}</a>` : `<span class="dsc-card-name">${esc(name)}</span>`}<span class="dsc-card-meta">${meta}</span></div>${chip(score)}</header>
    <h3 lang="fr">${titleHref ? `<a href="${titleHref}">${esc(title)}</a>` : esc(title || d_("untitled"))}</h3>
    <p class="dsc-card-bar" ${tip({ title: name, score, line: shares })}>${bar(neg, pos)}<span class="sr-only">${shares}</span></p>
    <footer class="dsc-card-foot"><div class="dsc-card-topics">${attacks ? `<span class="dsc-attacks">${attacks === 1 ? d_("attacks1") : fill(d_("attacksn"), { n: num(attacks) })}</span>` : ""}${tags}</div>${permalink ? `<a class="dsc-permalink" href="${permalink}">${d_("permalink")}</a>` : ""}${toggle(id)}</footer></article>`;
}

function pager(current, total, href) {
  if (total < 2) return "";
  const pages = [...new Set([1, ...[-2, -1, 0, 1, 2].map((step) => current + step), total])].filter((page) => page >= 1 && page <= total);
  return `<nav class="speech-pager numbered-pager" aria-label="Pagination"><ul class="numbered-pager-list">${pages.map((page, i) => `${i && page - pages[i - 1] > 1 ? `<li class="numbered-pager-gap" aria-hidden="true">…</li>` : ""}<li><a href="${href(page)}"${page === current ? ' aria-current="page"' : ""}>${num(page)}</a></li>`).join("")}</ul></nav>`;
}

/* ---- the hemicycle: breakdown-panel.tsx ---- */
function groupHemicycle(wedges, centre, under, wide) {
  const total = wedges.reduce((sum, w) => sum + w.n, 0), R = 190, inner = R * 0.48, mid = R * 0.74, W = wide ? 580 : 408, H = 210, f = (v) => v.toFixed(2);
  const polar = (radius, angle) => [radius * Math.sin(angle), -radius * Math.cos(angle)];
  let at = -Math.PI / 2;
  const laid = wedges.map((w) => { const span = w.n / total * Math.PI, start = at + 0.01, end = at + span - 0.01; at += span; return { ...w, span, start, end: Math.max(end, start + 0.004) }; });
  const path = ({ start, end, span }) => {
    const round = span * inner > 16 ? 4 : 0.5, a = inner + round, b = R - round, mean = (start + end) / 2, s = start + Math.asin(round / b), e = end - Math.asin(round / b), si = Math.min(start + Math.asin(round / a), mean), ei = Math.max(end - Math.asin(round / a), mean), large = e - s > Math.PI ? 1 : 0;
    const [x0, y0] = polar(b, s), [x1, y1] = polar(b, e), [x2, y2] = polar(a, ei), [x3, y3] = polar(a, si);
    return [`M${f(x0)} ${f(y0)}A${b} ${b} 0 ${large} 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${a} ${a} 0 ${large} 0 ${f(x3)} ${f(y3)}Z`, round];
  };
  const taken = { left: [], right: [] };
  const outside = (w) => { const angle = (w.start + w.end) / 2, side = Math.sin(angle) < 0 ? "left" : "right", sign = side === "left" ? -1 : 1, [x0, y0] = polar(R + 2, angle), x1 = polar(R + 14, angle)[0];
    let y = Math.min(polar(R + 14, angle)[1], -4); while (taken[side].some((other) => Math.abs(other - y) < 14)) y -= 14; taken[side].push(y);
    return `<path d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y)}L${f(x1 + sign * 10)} ${f(y)}" fill="none" stroke="#9aa3b2"/><text x="${f(x1 + sign * 14)}" y="${f(y + 4)}" text-anchor="${sign < 0 ? "end" : "start"}" class="dsc-hemi-label">${esc(w.label)}</text>`; };
  return `<svg class="dsc-hemi" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d_("hemi"))}"><g transform="translate(${W / 2} ${H - 8})">${laid.map((w) => { const [shape, round] = path(w), fillColor = toneColor(w.mean);
    return `<a href="${w.href}" aria-label="${esc(`${w.label}: ${toneValue(w.mean)}, ${speeches_(w.n)}`)}"${w.on ? ' aria-current="true"' : ""}>${w.on ? `<path class="dsc-hemi-selected" d="${shape}" stroke-width="${2 * round + 4}"/>` : ""}<path class="dsc-hemi-wedge" d="${shape}" fill="${fillColor}" stroke="${fillColor}" stroke-width="${2 * round}" ${w.tip}/></a>`; }).join("")}
    ${laid.map((w) => { if (w.span > 0.16) { const [x, y] = polar(mid, (w.start + w.end) / 2); return `<text x="${f(x)}" y="${f(y + 4)}" text-anchor="middle" class="dsc-hemi-label${toneIsDark(w.mean) ? " on-dark" : ""}">${esc(w.label)}</text>`; } return wide ? outside(w) : ""; }).join("")}
    <text y="-14" text-anchor="middle" class="dsc-hemi-value">${centre}</text><text y="2" text-anchor="middle" class="dsc-hemi-under">${esc(under)}</text></g></svg>`;
}

/* ---- tone by month, one line per side ---- */
const LINES_OF = { opposition: "#4a3aa7", majority: "#1baf7a", government: "#a8327a" };
function timeView(rows) {
  const months = new Map();
  for (const r of rows) { const key = `${r.day.slice(0, 7)}|${r.side}`; if (months.has(key)) months.get(key).push(r); else months.set(key, [r]); }
  const lines = Object.keys(LINES_OF).map((side) => ({ side, points: [...months].filter(([key, own]) => key.endsWith(`|${side}`) && own.length >= MIN_ROW).map(([key, own]) => ({ month: key.slice(0, 7), ...summary(own) })).sort((a, b) => a.month < b.month ? -1 : 1) })).filter((line) => line.points.length > 1);
  if (!lines.length) return `<div class="dsc-view"><p>${d_("timefew")}</p></div>`;
  const number = (month) => +month.slice(0, 4) * 12 + +month.slice(5) - 1, used = [...new Set(lines.flatMap((line) => line.points.map((p) => p.month)))].sort(), first = number(used[0]), last = number(used[used.length - 1]);
  const values = lines.flatMap((line) => line.points.map((p) => p.mean)), low = Math.min(-0.6, Math.floor(Math.min(...values) * 5) / 5), high = Math.max(0.2, Math.ceil(Math.max(...values) * 5) / 5);
  const W = 760, H = 300, L = 44, R = 205, T = 12, B = 34, x = (month) => L + (number(month) - first) / Math.max(1, last - first) * (W - L - R), y = (value) => T + (high - value) / (high - low) * (H - T - B);
  const name = (month, style) => new Date(`${month}-15T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { month: style, year: "numeric" });
  const ticks = []; for (let v = high; v >= low - 1e-9; v -= 0.2) ticks.push(Math.abs(v) < 1e-9 ? 0 : v);
  const path = (points) => points.map((p, i) => `${i && number(p.month) - number(points[i - 1].month) === 1 ? "L" : "M"}${x(p.month).toFixed(1)} ${y(p.mean).toFixed(1)}`).join("");
  const labels = lines.map((line) => ({ side: line.side, y: y(line.points[line.points.length - 1].mean) })).sort((a, b) => a.y - b.y); labels.forEach((one, i) => { if (i && one.y - labels[i - 1].y < 17) one.y = labels[i - 1].y + 17; });
  const wide = Math.max(24, (W - L - R) / Math.max(1, last - first)), at = (month) => lines.map((line) => [line, line.points.find((p) => p.month === month)]).filter(([, p]) => p);
  const quarter = used.filter((month, i) => !i || number(month) - first >= 0 && ["01", "04", "07", "10"].includes(month.slice(5)) && x(month) - x(used[0]) > 90);
  return `<div class="dsc-view"><h3 class="dsc-mep-h">${d_("timeh")}</h3><div class="scroll"><svg class="time" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d_("timeh"))}">
    ${ticks.map((v) => `<path d="M${L} ${y(v).toFixed(1)}H${W - R}" class="${v === 0 ? "zero" : "grid"}"/><text x="${L - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${toneValue(v)}</text>`).join("")}
    ${quarter.map((month) => `<text x="${x(month).toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(name(month, "short"))}</text>`).join("")}
    ${lines.map((line) => `<path d="${path(line.points)}" fill="none" stroke="${LINES_OF[line.side]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${line.points.map((p) => `<circle cx="${x(p.month).toFixed(1)}" cy="${y(p.mean).toFixed(1)}" r="4" fill="${LINES_OF[line.side]}" stroke="#fff" stroke-width="1.5"/>`).join("")}`).join("")}
    ${labels.map((one) => `<circle cx="${W - R + 14}" cy="${one.y.toFixed(1)}" r="4" fill="${LINES_OF[one.side]}"/><text x="${W - R + 23}" y="${(one.y + 4).toFixed(1)}" class="name">${esc(d_("side")[one.side])}</text>`).join("")}
    ${used.map((month) => `<g class="col" ${tip({ title: name(month, "long"), lines: at(month).map(([line, p]) => [LINES_OF[line.side], toneValue(p.mean), `${d_("side")[line.side]}, ${speeches_(p.n)}`]) })}><rect x="${(x(month) - wide / 2).toFixed(1)}" y="${T}" width="${wide.toFixed(1)}" height="${H - T - B}" fill="transparent"/><path d="M${x(month).toFixed(1)} ${T}V${H - B}"/></g>`).join("")}</svg></div>
    <p class="dsc-foot">${d_("timenote")}</p><details class="dsc-about"><summary>${d_("astable")}</summary><div class="scroll"><table><thead><tr><th scope="col">${d_("month")}</th>${lines.map((line) => `<th scope="col" class="num">${esc(d_("side")[line.side])}</th>`).join("")}</tr></thead><tbody>${used.map((month) => `<tr><th scope="row">${esc(name(month, "long"))}</th>${lines.map((line) => { const p = line.points.find((one) => one.month === month); return `<td class="num">${p ? `${toneValue(p.mean)} <span class="muted small">(${num(p.n)})</span>` : "–"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></details><p class="dsc-foot">${d_("sidesfoot")}</p></div>`;
}

/* ---- the page ---- */
let feed;       // the rows as objects, built once
const GOV = -1, NOGROUP = -2;
async function loadFeed() {
  if (feed) return feed;
  const data = await get("discourse.json");
  const rows = data.rows.map((r, i) => ({ i, day: data.days[r[0]], topic: r[1], com: r[2], person: r[3], group: r[4], side: data.sides[r[5]], score: r[6], neg: r[7], pos: r[8], attacks: r[9], said: r[10], position: r[11] }));
  return feed = { ...data, rows };
}
const sittingOf = (F, i) => { let found = ""; for (const [record, first] of F.starts ??= Object.entries(F.sittings).sort((a, b) => a[1] - b[1])) { if (first > i) break; found = record; } return found; };
const speechLink = (F, r) => `#/speech/${sittingOf(F, r.i)}/${r.position}`;
const loadSpeech = async (F, i) => { const [record, , list] = (await get(`sentences/${Math.floor(i / F.chunk)}.json`))[i % F.chunk]; return { record, list }; };
/* Addresses name a debate, committee or person by something that survives a rebuild, never by its place in a list. */
const slug = (text) => fold(text).replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const topicKey = (F, i) => slug(F.topics[i]), personKey = (F, i) => F.people[i][0];
const keysOf = (F) => F.keys ??= { topic: new Map([...F.topics.map((name, i) => [slug(name), String(i)]), ...F.committees.map((name, i) => [`com-${slug(name)}`, `c${i}`])]), person: new Map(F.people.map(([id], i) => [id, String(i)])) };
/** Between the address and the numbers the page works with. */
function decodeQuery(F, q) { const keys = keysOf(F); if (q.topic) q.topic = keys.topic.get(q.topic) ?? ""; if (q.person) q.person = q.person.split(",").map((id) => keys.person.get(id)).filter(Boolean).join(","); return q; }
const encodeQuery = (F, q) => ({ ...q, ...(q.topic ? { topic: q.topic[0] === "c" ? `com-${slug(F.committees[+q.topic.slice(1)])}` : topicKey(F, +q.topic) } : {}), ...(q.person ? { person: q.person.split(",").map((i) => personKey(F, +i)).join(",") } : {}) });
/** What a card says about a speech of the feed, the same on every page. */
const cardOf = (F, r) => { const [id, name, isDeputy] = F.people[r.person];
  return { id: r.i, name, photo: M.people[id], href: isDeputy ? `#/deputy/${id}/tone` : "", color: groupColor(r.group), title: F.topics[r.topic], score: r.score, neg: r.neg, pos: r.pos, attacks: r.attacks, permalink: speechLink(F, r),
    meta: `<span class="dsc-card-group">${r.group === NOGROUP ? "" : r.group >= 0 && M.groups[I.groups[r.group].code] ? logo(M.groups[I.groups[r.group].code]) : `<i class="dot" style="background:${esc(groupColor(r.group))}"></i>`}${esc(groupName(r.group))}</span>${r.side === "unaligned" || r.side === "government" ? "" : `<span>${d_("side")[r.side]}</span>`}<time datetime="${r.day}">${day(r.day)}</time>` }; };
const groupName = (g) => g === GOV ? d_("gov") : g === NOGROUP ? d_("nogroup") : I.groups[g].code;
const groupColor = (g) => g < 0 ? "#163980" : I.groups[g].color;

async function discoursePage(query) {
  if (!feed) main.innerHTML = `<p class="muted">${t("loading")}</p>`;
  const still = visit(), F = await loadFeed(), q = decodeQuery(F, Object.fromEntries(query));
  if (!still()) return;                 // the reader has moved on
  const raw = (changes) => { const next = { ...q, ...changes }; if (!("page" in changes)) next.page = null; const kept = new URLSearchParams(Object.entries(encodeQuery(F, next)).filter(([, value]) => value)); return `#/discourse${kept.size ? `?${kept}` : ""}`; }, href = (changes) => esc(raw(changes));
  const com = /^c\d+$/.test(q.topic) ? +q.topic.slice(1) : null, chosen = com === null && /^\d+$/.test(q.topic || "") && F.topics[+q.topic] ? +q.topic : null, picked = com !== null && F.committees[com] ? `c${com}` : chosen;
  const label = com !== null && F.committees[com] ? `${d_("committee")} ${topic(F.committees[com])}` : chosen !== null ? F.topics[chosen] : null, french = chosen !== null ? ' lang="fr"' : "";
  const sel = Object.fromEntries(["side", "group", "person"].map((kind) => [kind, (q[kind] || "").split(",").filter(Boolean)]));
  const matches = { side: (r) => sel.side.includes(r.side), group: (r) => sel.group.includes(String(r.group)), person: (r) => sel.person.includes(String(r.person)) };
  const facets = (rows, except) => ["side", "group", "person"].reduce((left, kind) => kind === except || !sel[kind].length ? left : left.filter(matches[kind]), rows);
  const flip = (kind, value) => href({ [kind]: (sel[kind].includes(String(value)) ? sel[kind].filter((v) => v !== String(value)) : [...sel[kind], value]).join(",") });
  const inTime = F.rows.filter((r) => (!q.from || r.day >= q.from) && (!q.to || r.day <= q.to));
  const onTopic = picked === null ? inTime : inTime.filter((r) => com !== null ? r.com === com : r.topic === chosen);
  const toned = q.band ? onTopic.filter((r) => bandOf(r.score) === q.band) : onTopic, listed = [...facets(toned)];
  if (q.sort === "oldest") listed.reverse(); else if (q.sort === "most_negative") listed.sort((a, b) => a.score - b.score); else if (q.sort === "most_positive") listed.sort((a, b) => b.score - a.score); else if (q.sort === "most_attacks") listed.sort((a, b) => b.attacks - a.attacks || a.score - b.score);
  const everyTopic = grouped(inTime.filter((r) => r.topic >= 0), (r) => r.topic), topics = everyTopic.filter((s) => s.n >= MIN_ROW);
  const faceted = Object.values(sel).some((list) => list.length), view = ["sides", "groups", "people", "time"].includes(q.tab) ? q.tab : null;
  const rowTip = (s, title) => tip({ title, score: s.mean, range: s.n > 1 ? range(s) : "", line: `${speeches_(s.n)} · ${fill(d_("spread"), { n: share(s.neg), u: share(Math.max(0, 1 - s.neg - s.pos)), p: share(s.pos) })}`, warning: s.n < MIN_ROW ? d_("few") : "" });

  const shown = q.debates === "all" ? topics : topics.slice(0, 14);
  if (chosen !== null && !shown.some((s) => s.key === chosen)) { const own = everyTopic.find((s) => s.key === chosen); if (own) shown.unshift(own); }
  const debate = (s) => `<li><a href="${href({ topic: String(s.key) })}"${s.key === chosen ? ' aria-current="true"' : ""} ${rowTip(s, F.topics[s.key])}><span class="deb-name" lang="fr">${esc(F.topics[s.key])}</span><span class="deb-n">${num(s.n)}</span><span class="deb-line" aria-hidden="true"><i style="left:${(Math.max(-0.6, Math.min(0.6, s.mean)) + 0.6) / 1.2 * 100}%;background:${toneColor(s.mean)}"></i></span><span class="deb-tone">${toneValue(s.mean)}</span></a></li>`;
  const scale = `<span class="dsc-scale"><span>${d_("band").negative}</span><span class="dsc-scale-swatches" aria-hidden="true">${[-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6].map((v) => `<span style="background:${toneColor(v)}"></span>`).join("")}</span><span>${d_("band").positive}</span></span>`;

  /* the breakdown */
  const row = (s, name, kind, value) => `<li><a class="dsc-row" href="${flip(kind, value)}"${sel[kind].includes(String(value)) ? ' aria-current="true"' : ""} ${rowTip(s, name)}><span class="dsc-row-name party">${kind === "group" && value >= 0 ? logo(M.groups[I.groups[value].code], I.groups[value].code, I.groups[value].color, "mid") : ""}<b>${esc(name)}</b>&nbsp; <span>${speeches_(s.n)}</span></span><span class="dsc-row-tone">${chip(s.mean)}${interval(s)}</span></a></li>`;
  const about = (text) => `<details class="dsc-about"><summary>${d_("about")}</summary><p class="dsc-foot">${text}</p></details>`;
  const views = {
    groups() {
      const rows = facets(onTopic, "group"), all = grouped(rows, (r) => r.group);
      return `<div class="dsc-view"><div class="dsc-view-notes"><ul class="dsc-rows">${all.map((s) => row(s, groupName(s.key), "group", s.key)).join("")}</ul><p class="dsc-foot dsc-hint">${d_("hintgroup")}</p><p class="dsc-foot">${d_("groupsfoot")}</p>${about(d_("rowsabout"))}</div></div>`;
    },
    sides() {
      const all = grouped(facets(onTopic, "side"), (r) => r.side);
      return `<div class="dsc-view"><ul class="side-cards">${F.sides.map((side) => all.find((s) => s.key === side)).filter(Boolean).map((s) => `<li><a class="dsc-mep side-card" href="${flip("side", s.key)}"${sel.side.includes(s.key) ? ' aria-current="true"' : ""} ${rowTip(s, d_("side")[s.key])}><span class="side-swatch" style="background:${toneColor(s.mean)}" aria-hidden="true"></span><span class="dsc-mep-name">${d_("side")[s.key]}</span><span class="dsc-mep-tone">${chip(s.mean)}${bar(s.neg, s.pos)}</span><span class="dsc-mep-meta">${speeches_(s.n)} · ${range(s)}</span></a></li>`).join("")}</ul><p class="dsc-foot dsc-hint">${d_("hintside")}</p><p class="dsc-foot">${d_("sidesfoot")}</p>${about(d_("rowsabout"))}</div>`;
    },
    time() { return timeView(facets(onTopic)); },
    people() {
      if (picked === null) return `<p class="dsc-view">${d_("pick")} <a href="#/ranking">${r_("link")}</a></p>`;
      const rows = facets(onTopic, "person"), last = new Map(); for (const r of rows) if (!last.has(r.person)) last.set(r.person, r);
      const all = grouped(rows, (r) => r.person), enough = all.filter((s) => s.n >= MIN_PERSON).sort((a, b) => a.mean - b.mean), half = Math.min(PEOPLE_LIST, Math.ceil(enough.length / 2));
      const one = (s) => { const at = last.get(s.key), name = F.people[s.key][1]; return `<li><a class="dsc-mep" href="${flip("person", s.key)}"${sel.person.includes(String(s.key)) ? ' aria-current="true"' : ""}>${face(name, groupColor(at.group), "dsc-mep-face", M.people[F.people[s.key][0]])}<span class="dsc-mep-name">${esc(name)}</span><span class="dsc-mep-tone">${chip(s.mean)}${bar(s.neg, s.pos)}</span><span class="dsc-mep-meta">${[at.group === GOV ? "" : groupName(at.group), d_("side")[at.side], speeches_(s.n), range(s)].filter(Boolean).map(esc).join(" · ")}</span></a></li>`; };
      const block = (rows_, title, tone) => rows_.length ? `<div class="dsc-mep-list"><h3 class="dsc-mep-h dsc-${tone}">${title}</h3><ul>${rows_.map(one).join("")}</ul></div>` : "";
      return `<div class="dsc-view dsc-view-meps"><p class="dsc-language-note" role="note">${d_("peoplenote")}</p>${enough.length ? `<div class="dsc-mep-lists">${block(enough.slice(0, half), d_("neg"), "negative")}${block(enough.slice(half).slice(-PEOPLE_LIST).reverse(), d_("pos"), "positive")}</div>` : `<p role="status">${d_("peoplenone")}</p>`}<p class="dsc-foot dsc-hint">${d_("hintperson")}</p><p class="dsc-foot">${fill(d_("peoplefoot"), { listed: num(enough.length), below: num(all.length - enough.length) })}</p>${about(d_("peopleabout"))}</div>`;
    },
  };
  const heard = facets(onTopic, "group"), wedges = grouped(heard.filter((r) => r.group >= 0), (r) => r.group).sort((a, b) => a.key - b.key).map((s) => ({ ...s, label: groupName(s.key), href: flip("group", s.key), on: sel.group.includes(String(s.key)), tip: rowTip(s, I.groups[s.key].name) }));
  const narrowed = sel.side.length + sel.person.length > 0;
  const tabs = ["speeches", "sides", "groups", "people", "time"].map((key) => `<a href="${href({ tab: key === "speeches" ? null : key })}"${(view ?? "speeches") === key ? ' aria-current="page"' : ""}>${key === "speeches" ? d_("alltab") : d_("tabs")[key]}</a>`).join("");

  /* filters */
  const years = [...new Set(F.days.map((one) => one.slice(0, 4)))].reverse(), year = years.find((y) => q.from === `${y}-01-01` && q.to === `${y}-12-31`), sort = D.en.sort[q.sort] ? q.sort : "newest";
  const pill = (text, changes, on) => `<a class="dsc-pill" href="${href(changes)}"${on ? ' aria-current="true"' : ""}>${text}</a>`;
  const facetLabel = (kind, value) => kind === "side" ? d_("side")[value] : kind === "group" ? groupName(+value) : F.people[value]?.[1] ?? value;
  const chosenFacets = ["side", "group", "person"].filter((kind) => sel[kind].length), whole = picked !== null && !faceted && !q.band && onTopic.length ? summary(onTopic) : null;
  const pages = Math.max(1, Math.ceil(listed.length / FEED)), page = Math.min(pages, Math.max(1, +q.page || 1));
  const card = (r) => speechCard({ ...cardOf(F, r), titleHref: r.topic >= 0 && r.topic !== chosen ? href({ topic: String(r.topic) }) : "",
    tags: r.com >= 0 ? `<ul class="dsc-tags"><li><a href="${href({ topic: `c${r.com}` })}"${r.com === com ? ' aria-current="true"' : ""}>${d_("committee")} ${esc(topic(F.committees[r.com]))}</a></li></ul>` : "" });

  main.innerHTML = `<div class="dsc-shell">
    <section class="hero"><div class="hero-text"><h1>${d_("h1")}</h1><p>${d_("lead")}</p><p class="hero-links"><span class="dsc-badge">${d_("badge")}</span> <a href="#/about">${d_("how")}</a></p>
        <div class="dsc-topic-search" role="search"><input type="search" role="combobox" aria-label="${d_("search")}" placeholder="${d_("search")}" autocomplete="off" aria-expanded="false" aria-controls="dsc-options" aria-autocomplete="list" value="${esc(label ?? "")}">${label ? `<a class="dsc-topic-clear" href="${href({ topic: null, side: null, group: null, person: null })}" aria-label="${d_("clear")}">×</a>` : ""}<ul id="dsc-options" role="listbox" class="dsc-topic-results" hidden></ul></div></div>
      <figure class="hero-hemi">${wedges.length ? groupHemicycle(wedges, toneValue(summary(heard).mean), narrowed ? fill(d_("centref"), { n: speeches_(heard.length) }) : speeches_(heard.length), true) : ""}<figcaption>${scale}<span>${d_("legend")}</span></figcaption></figure></section>
    <div class="columns"><aside class="debates" aria-label="${d_("topics")}"><h2>${d_("topics")}</h2>${topics.length ? `<ul><li><a href="${href({ topic: null, person: null })}"${picked === null ? ' aria-current="true"' : ""}><span class="deb-name">${d_("alldebates")}</span><span class="deb-n">${num(inTime.length)}</span></a></li>${shown.map(debate).join("")}</ul><a class="deb-more" href="${href({ debates: q.debates === "all" ? null : "all", page: q.page })}">${d_(q.debates === "all" ? "less" : "more")}</a>` : `<p role="status">${d_("empty")}</p>`}${about(fill(d_("coverage"), { hidden: num(everyTopic.length - topics.length), com: num(inTime.filter((r) => r.com >= 0).length), all: num(inTime.length) }))}</aside>
      <section class="reading"><header class="dsc-feed-head"><h2${french}>${label ? esc(label) : d_("alldebates")}</h2><p><strong>${num(listed.length)}</strong> ${d_("count")}${whole ? ` ${chip(whole.mean)} ${interval(whole)}` : ""}</p></header>
        <nav class="dsc-tabs">${tabs}</nav>
        ${faceted ? `<div class="dsc-facets" role="group">${chosenFacets.map((kind) => `<span class="dsc-facet-name">${d_("facet")[kind]}</span>${sel[kind].map((value) => `<a class="dsc-facet" href="${flip(kind, value)}" aria-label="${esc(fill(d_("remove"), { v: facetLabel(kind, value) }))}">${esc(facetLabel(kind, value))} <span aria-hidden="true">×</span></a>`).join("")}`).join("")}<a class="dsc-facets-clear" href="${href({ side: null, group: null, person: null })}">${d_("clearall")}</a></div>` : ""}
        ${view ? views[view]() : `<div class="dsc-finder-row"><nav class="dsc-pills" aria-label="${t("tone")}">${pill(d_("all"), { band: null }, !q.band)}${["negative", "neutral", "positive"].map((b) => pill(d_("band")[b], { band: b }, q.band === b)).join("")}</nav>
          <div class="dsc-menus"><details class="dsc-menu"><summary>${year ?? (q.from || q.to ? `${q.from ? day(q.from) : "…"} – ${q.to ? day(q.to) : "…"}` : d_("anytime"))} ▾</summary><div class="dsc-menu-panel dsc-dates"><ul><li><a href="${href({ from: null, to: null })}">${d_("anytime")}</a></li>${years.map((y) => `<li><a href="${href({ from: `${y}-01-01`, to: `${y}-12-31` })}"${y === year ? ' aria-current="true"' : ""}>${y}</a></li>`).join("")}</ul><form><label>${d_("from")}<input type="date" name="from" value="${esc(q.from || "")}"></label><label>${d_("to")}<input type="date" name="to" value="${esc(q.to || "")}"></label><button type="submit">${d_("apply")}</button></form></div></details>
          <details class="dsc-menu"><summary>${d_("sort")[sort]} ▾</summary><ul class="dsc-menu-panel">${Object.keys(D.en.sort).map((key) => `<li><a href="${href({ sort: key === "newest" ? null : key })}"${key === sort ? ' aria-current="true"' : ""}>${d_("sort")[key]}</a></li>`).join("")}</ul></details></div></div>
        ${listed.length ? "" : `<p role="status">${d_("none")} <a href="#/discourse">${d_("reset")}</a></p>`}
        <div class="dsc-list">${listed.slice((page - 1) * FEED, page * FEED).map(card).join("")}</div>${pager(page, pages, (to) => href({ page: String(to) }))}`}</section></div></div>`;

  /* behaviour */
  const shell = main.firstElementChild, input = shell.querySelector(".dsc-topic-search input"), options = document.getElementById("dsc-options");
  if (!view) wireSentences(shell.querySelector(".dsc-list"), async (id) => { const { record, list } = await loadSpeech(F, +id); return { list, link: out(`${SITE}/17/comptes-rendus/seance/${esc(record)}`, d_("read")) }; });
  shell.querySelector(".dsc-dates form")?.addEventListener("submit", (event) => { event.preventDefault(); const form = Object.fromEntries(new FormData(event.target)); location.hash = raw({ from: form.from, to: form.to }); });
  const choices = [...F.committees.map((name, i) => ({ id: `c${i}`, label: `${d_("committee")} ${topic(name)}`, n: inTime.filter((r) => r.com === i).length })), ...everyTopic.map((s) => ({ id: String(s.key), label: F.topics[s.key], n: s.n, fr: true }))].filter((one) => one.n).map((one) => ({ ...one, folded: fold(one.label) }));
  let found = [], active = 0;
  const suggest = () => {
    const needle = input.value === label ? "" : fold(input.value.trim()), words = needle.split(/\s+/);
    found = choices.filter((one) => words.every((word) => one.folded.includes(word))).sort((a, b) => (needle ? b.folded.startsWith(needle) - a.folded.startsWith(needle) : 0) || b.n - a.n).slice(0, 60); active = 0;
    options.innerHTML = found.length ? found.map((one, i) => `<li id="dsc-o${i}" role="option" data-i="${i}" aria-selected="${i === 0}"${i ? "" : ' class="is-active"'}><span${one.fr ? ' lang="fr"' : ""}>${esc(one.label)}</span><span class="dsc-topic-count">${num(one.n)}</span></li>`).join("") : `<li class="dsc-topic-none" role="status">${d_("nomatch")}</li>`;
    options.hidden = false; input.setAttribute("aria-expanded", "true"); input.setAttribute("aria-activedescendant", "dsc-o0");
  };
  const mark = (to, scroll) => { options.children[active]?.classList.remove("is-active"); options.children[active]?.setAttribute("aria-selected", "false"); active = to; const li = options.children[active]; li?.classList.add("is-active"); li?.setAttribute("aria-selected", "true"); if (scroll) li?.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", `dsc-o${active}`); };
  const hide = () => { options.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
  const choose = () => { if (found[active]) { hide(); location.hash = raw({ topic: found[active].id }); } };
  input.addEventListener("focus", () => { if (label) input.select(); suggest(); }); input.addEventListener("input", suggest); input.addEventListener("blur", hide);
  input.addEventListener("keydown", (event) => { if (event.key === "Escape") hide(); else if (event.key === "Enter") { event.preventDefault(); if (!options.hidden) choose(); } else if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); if (options.hidden) suggest(); else if (found.length) mark((active + (event.key === "ArrowDown" ? 1 : found.length - 1)) % found.length, true); } });
  options.addEventListener("mousedown", (event) => event.preventDefault()); options.addEventListener("mousemove", (event) => { const li = event.target.closest("[data-i]"); if (li && +li.dataset.i !== active) mark(+li.dataset.i, false); }); options.addEventListener("click", (event) => { const li = event.target.closest("[data-i]"); if (li) { active = +li.dataset.i; choose(); } });
}

/* ---- one speech, with an address of its own: #/speech/<sitting>/<position in the sitting> ---- */
async function speechPage(record, position) {
  main.innerHTML = `<p class="muted">${t("loading")}</p>`;
  const still = visit(), F = await loadFeed(), first = F.sittings[record];
  let r; if (first !== undefined) for (let i = first; i < F.rows.length && sittingOf(F, i) === record; i++) if (F.rows[i].position === +position) { r = F.rows[i]; break; }
  if (!r) { if (still()) main.innerHTML = `<h1>${t("missing")}</h1><p>${d_("gone")}</p>`; return; }
  const { list } = await loadSpeech(F, r.i);
  if (!still()) return;
  // rows run from the last speech to the first
  const same = (step) => { for (let i = r.i + step; F.rows[i]?.day === r.day; i += step) if (F.rows[i].topic === r.topic) return F.rows[i]; };
  const beside = (one, label) => one ? `<a href="${speechLink(F, one)}"><small>${label}</small>${esc(F.people[one.person][1])} ${chip(one.score)}</a>` : "<span></span>";
  const it = cardOf(F, r);
  main.innerHTML = `<div class="dsc-shell speech-page"><header class="dsc-card-who">${face(it.name, it.color, "dsc-card-face large", it.photo)}<div class="dsc-card-id"><h1>${it.href ? `<a class="dsc-card-name" href="${it.href}">${esc(it.name)}</a>` : esc(it.name)}</h1><span class="dsc-card-meta">${it.meta}</span></div>${chip(r.score)}</header>
    <h2 lang="fr">${esc(it.title ?? d_("untitled"))}</h2>${bar(r.neg, r.pos)}
    <p class="speech-facts">${fill(d_("shares"), { n: share(r.neg), p: share(r.pos) })}${r.attacks ? ` · <span class="dsc-attacks">${r.attacks === 1 ? d_("attacks1") : fill(d_("attacksn"), { n: num(r.attacks) })}</span>` : ""}</p>
    ${sentenceFlow(list)}
    <p class="speech-links">${out(`${SITE}/17/comptes-rendus/seance/${esc(record)}`, d_("read"))} <button type="button" class="dsc-toggle" id="copy">${d_("copy")}</button>${r.topic >= 0 ? ` <a href="#/discourse?topic=${topicKey(F, r.topic)}">${d_("debate")}</a>` : ""} <a href="#/about">${d_("how")}</a></p>
    <nav class="speech-beside">${beside(same(1), d_("before"))}${beside(same(-1), d_("after"))}</nav></div>`;
  document.getElementById("copy").addEventListener("click", async ({ currentTarget: button }) => { try { await navigator.clipboard.writeText(location.href); button.textContent = d_("copied"); } catch { prompt(d_("copy"), location.href); } });
}

/* ---- hover cards and menus, for every page: discourse-shell.tsx ---- */
const tipBox = document.createElement("div"); tipBox.className = "dsc-tip dsc-page"; tipBox.hidden = true; tipBox.setAttribute("aria-hidden", "true"); document.body.append(tipBox);
let tipOf = null;
document.addEventListener("pointermove", (event) => {
  const source = event.pointerType === "touch" ? null : event.target.closest?.("[data-tip]");
  if (!source) { tipBox.hidden = true; tipOf = null; return; }
  if (source !== tipOf) { tipOf = source; const data = JSON.parse(source.dataset.tip); tipBox.innerHTML = `<b>${esc(data.title)}</b>${data.lines ? data.lines.map(([color, value, label]) => `<div class="tip-line"><i style="background:${esc(color)}"></i><strong>${esc(value)}</strong> ${esc(label)}</div>`).join("") : ""}<div${data.score === undefined ? " hidden" : ""}>${data.score === undefined ? "" : chip(data.score)}${data.range ? `<span class="dsc-interval">${data.range}</span>` : ""}</div>${data.line ? `<div>${esc(data.line)}</div>` : ""}${data.warning ? `<div class="dsc-tip-warning">${esc(data.warning)}</div>` : ""}`; }
  tipBox.hidden = false; tipBox.style.left = `${Math.min(event.clientX + 14, innerWidth - 250)}px`; tipBox.style.top = `${Math.min(event.clientY + 14, innerHeight - 110)}px`;
});
addEventListener("hashchange", () => { tipBox.hidden = true; tipOf = null; });

/* The value of one sentence, above the line pointed at. Not a ::after of the sentence: a sentence runs over
   several lines, and Safari squeezes a box placed in it to the width left on the first one. */
const valueBox = document.createElement("div"); valueBox.className = "dsc-value"; valueBox.hidden = true; valueBox.setAttribute("aria-hidden", "true"); document.body.append(valueBox);
const hideValue = () => { valueBox.hidden = true; };
function showValue(sentence, x, y) {
  const lines = [...sentence.getClientRects()], line = lines.find((r) => y >= r.top && y <= r.bottom && x >= r.left && x <= r.right) ?? lines[0];
  valueBox.textContent = sentence.dataset.value; valueBox.hidden = false;
  const { width, height } = valueBox.getBoundingClientRect(), left = x === undefined ? line.left : x - width / 2;
  valueBox.style.left = `${Math.max(4, Math.min(left, document.documentElement.clientWidth - width - 4))}px`; valueBox.style.top = `${line.top >= height ? line.top - height : line.bottom}px`;
}
document.addEventListener("pointermove", (event) => { if (event.pointerType === "touch") return; const sentence = event.target.closest?.(".dsc-sentence"); if (sentence) showValue(sentence, event.clientX, event.clientY); else hideValue(); });
document.addEventListener("focusin", (event) => { if (event.target.matches?.(".dsc-sentence")) showValue(event.target); });
document.addEventListener("focusout", hideValue); addEventListener("scroll", hideValue, { passive: true }); addEventListener("hashchange", hideValue);
document.addEventListener("click", (event) => document.querySelectorAll("details.dsc-menu[open],details.mobile-nav[open],details.language-picker[open]").forEach((menu) => { if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false; }));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") document.querySelectorAll("details.dsc-menu[open],details.mobile-nav[open],details.language-picker[open]").forEach((menu) => { menu.open = false; }); });
