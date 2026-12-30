"use strict";
/* Static site over data/*.json (written by export_site.py). Every string from the data goes through esc(). */
const T = {
  en: { ranking:"Ranking", credits:"Photo and logo credits", creditlead:"Portraits and logos come from Wikimedia Commons under free licences. We only resized them and framed the portraits on the face. Logos are trademarks of their parties; showing them does not mean the parties or the people support this site. People without a free portrait are shown with their initials.", photoby:"Photo", logonote:"Logo: the party a group is named after. Not every member of the group belongs to that party. Without a logo: GDR and LIOT bring several parties together, and there is no free file of the Socialists’ logo.", brand:"The Assembly in words", discourse:"Speeches", candidates:"Candidates", candidate:"Candidate", tone:"Tone", tonelead:"How negative the wording of their parliamentary speeches is, next to comparable speakers. Alphabetical order, no ranking.", norecord:"No parliamentary speeches since 2003 in the sources used, so nothing to measure:", scale:"−1 negative · +1 positive", side:{opposition:"in opposition",majority:"on the government side",unaligned:"without a declared side"}, peersside:"others on the same side, in the same chamber and term", peersall:"all others in the same chamber and term, on either side", peersin:"others in the same chamber, job and term", samedebate:"Against comparable speakers in the same debate", more_neg:"More negative wording than", less_neg:"Less negative wording than", unclear:"No clear difference from", range:"95 % range", negs:"negative sentences", scoredn:"speeches scored", toofew:"Too few speeches for an average", debates:"debates", person_:"This person", peers_:"Comparable speakers", sort:"Order", mostneg:"Most negative first", mostpos:"Most positive first", where:"Where", chamber:{Senate:"Senate",Assembly:"National Assembly",Europarl:"EU Parliament"}, job:{parliament:"as a member",government:"as a minister"}, termn:"term", eu_only:"French-language speeches only", onlytopic:"But not once compared inside the same debates, so the subjects they speak on may explain it.", gaps:"Not covered yet: the Assembly before June 2022, so part of the record of several candidates is missing (Le Pen, Mélenchon, Philippe). Rallies, interviews, television and social media are not covered at all.", provisional:"Provisional list: people reported as declared on 24 December 2026. The official list comes from the Constitutional Council in March 2027.", tonewarn:"This measures wording, not character, honesty or policy. Negative wording is not automatically bad: a speech about a war or a crime scores negative too. Opposition is compared with opposition, the government side with the government side, ministers with ministers. The score comes from a language model that has not yet been checked by human readers of French.", votes:"Votes", deputies:"Deputies", groups:"Groups", compare:"Compare", about:"Method", other:"Français", search:"Search in titles", name:"Name", show:"Which votes", main:"Main votes (whole texts, censure, statements)", all:"All votes", topic:"Lead committee", any:"All", result:"Result", adopted:"Adopted", rejected:"Rejected", from:"From", to:"To", found:"votes", newest:"Newest first", closest:"Closest first",
    p:"For", c:"Against", a:"Abstention", x:"Held office, did not vote", "-":"Did not vote", m:"Not recorded", ".":"No seat that day", prev:"← Newer", next:"Older →", page:"Page", of:"of", source:"Official page", record:"Transcript of the sitting", bill:"Bill", linked:"Bill found by title and sitting, not named by the Assemblée", by:"Requested by", needed:"Votes needed", rebels:"Voted differently from their group", none:"Nobody.", bygroup:"By group", line:"Group majority", tie:"tie", proxy:"by proxy", fix:"Corrections after the vote", fixnote:"These deputies said afterwards that they meant to vote differently. The official result does not change.", meant:"meant",
    censure:"On a motion of censure only votes for are recorded. Deputies who did not vote for it are not shown as against or absent.", allgroups:"All groups", current:"Seated today", former:"No longer seated", district:"constituency", since:"since", stats:"Votes in figures", took:"Took part in votes", withg:"Voted with their group", solemn:"Solemn votes", whole:"Votes on whole texts", tooknote:"Not attendance: most votes are on amendments, and half of all votes had 130 voters or fewer, out of 577 deputies.", ni:"Sits without a group, so there is no group majority to compare with.", agree:"Agreement with each group", agreenote:"Share of this deputy's votes that match the group's majority.", speeches:"Speeches", profile:"Official profile", read:"Read in the transcript", more:"Show more", shorter:"shorter contributions not shown", searchs:"Search in these speeches", diff:"Only votes against their group", committee:"Committee",
    seats:"Deputies", unity:"Unity", unitynote:"Unity: share of ballots cast like the group's own majority. The table below: how often two groups' majorities took the same side.", pairs:"How often groups vote alike", choose:"Choose two deputies", same:"Same position", shared:"votes both cast", differ:"Where they differed", few:"No votes in common.", missing:"Not found", failed:"The data could not be loaded. Open the site through a web server (see README), not as a file.", loading:"Loading…", foot:"Source: Assemblée nationale, open data, Licence Ouverte. Data as of", proto:"Independent prototype, with no link to the Assemblée nationale. Titles and speeches are in the original French.", skip:"Skip to content",
    kinds:{whole:"Whole text",censure:"Motion of censure",rejection:"Motion to reject",amendment:"Amendment",subamendment:"Sub-amendment",article:"Article",part:"Part of the budget",statement:"Government statement",procedure:"Procedure",other:"Other"} },
  fr: { ranking:"Classement", credits:"Crédits photos et logos", creditlead:"Les portraits et logos viennent de Wikimedia Commons, sous licence libre. Nous les avons seulement redimensionnés et avons centré les portraits sur le visage. Les logos sont des marques des partis ; leur présence ne signifie pas que les partis ou les personnes soutiennent ce site. Sans portrait libre, une personne est représentée par ses initiales.", photoby:"Photo", logonote:"Logo : le parti dont le groupe porte le nom. Tous les membres du groupe n’appartiennent pas à ce parti. Sans logo : GDR et LIOT réunissent plusieurs partis, et il n’existe pas de fichier libre du logo des socialistes.", brand:"L’Assemblée en mots", discourse:"Discours", candidates:"Candidats", candidate:"Candidat", tone:"Tonalité", tonelead:"À quel point les mots de leurs interventions parlementaires sont négatifs, à côté d’orateurs comparables. Ordre alphabétique, pas de classement.", norecord:"Aucune intervention parlementaire depuis 2003 dans les sources utilisées, donc rien à mesurer :", scale:"−1 négatif · +1 positif", side:{opposition:"dans l’opposition",majority:"du côté du gouvernement",unaligned:"sans camp déclaré"}, peersside:"les autres du même camp, même chambre, même législature", peersall:"tous les autres, même chambre, même législature, tous camps confondus", peersin:"les autres, même chambre, même fonction, même législature", samedebate:"Face aux orateurs comparables du même débat", more_neg:"Des mots plus négatifs que", less_neg:"Des mots moins négatifs que", unclear:"Pas de différence nette avec", range:"intervalle à 95 %", negs:"de phrases négatives", scoredn:"interventions mesurées", toofew:"Trop peu d’interventions pour une moyenne", debates:"débats", person_:"Cette personne", peers_:"Orateurs comparables", sort:"Ordre", mostneg:"Les plus négatives d’abord", mostpos:"Les plus positives d’abord", where:"Où", chamber:{Senate:"Sénat",Assembly:"Assemblée nationale",Europarl:"Parlement européen"}, job:{parliament:"comme parlementaire",government:"comme ministre"}, termn:"législature", eu_only:"interventions en français seulement", onlytopic:"Mais plus au sein des mêmes débats : les sujets abordés peuvent donc l’expliquer.", gaps:"Pas encore couvert : l’Assemblée avant juin 2022, il manque donc une partie du parcours de plusieurs candidats (Le Pen, Mélenchon, Philippe). Meetings, entretiens, télévision et réseaux sociaux ne sont pas couverts du tout.", provisional:"Liste provisoire : personnes données comme déclarées au 24 décembre 2026. La liste officielle sera celle du Conseil constitutionnel, en mars 2027.", tonewarn:"Ceci mesure des mots, pas un caractère, une honnêteté ou un programme. Des mots négatifs ne sont pas forcément un défaut : parler d’une guerre ou d’un crime donne aussi un score négatif. L’opposition est comparée à l’opposition, le camp du gouvernement au camp du gouvernement, les ministres aux ministres. Le score vient d’un modèle de langue qui n’a pas encore été vérifié par des lecteurs humains en français.", votes:"Scrutins", deputies:"Députés", groups:"Groupes", compare:"Comparer", about:"Méthode", other:"English", search:"Chercher dans les titres", name:"Nom", show:"Quels scrutins", main:"Scrutins principaux (textes entiers, censure, déclarations)", all:"Tous les scrutins", topic:"Commission saisie au fond", any:"Toutes", result:"Résultat", adopted:"Adopté", rejected:"Rejeté", from:"Du", to:"Au", found:"scrutins", newest:"Plus récents d’abord", closest:"Plus serrés d’abord",
    p:"Pour", c:"Contre", a:"Abstention", x:"En fonction, n’a pas voté", "-":"N’a pas voté", m:"Non enregistré", ".":"Pas de siège ce jour-là", prev:"← Plus récents", next:"Plus anciens →", page:"Page", of:"sur", source:"Page officielle", record:"Compte rendu de la séance", bill:"Dossier", linked:"Dossier retrouvé par le titre et la séance, non indiqué par l’Assemblée", by:"Demandé par", needed:"Voix requises", rebels:"Ont voté autrement que leur groupe", none:"Personne.", bygroup:"Par groupe", line:"Majorité du groupe", tie:"égalité", proxy:"par délégation", fix:"Mises au point", fixnote:"Ces députés ont indiqué après coup avoir voulu voter autrement. Le résultat officiel ne change pas.", meant:"voulait voter",
    censure:"Sur une motion de censure, seuls les votes pour sont enregistrés. Les autres députés ne sont comptés ni contre ni absents.", allgroups:"Tous les groupes", current:"En exercice", former:"Ne siègent plus", district:"circonscription", since:"depuis le", stats:"Votes en chiffres", took:"Participation aux scrutins", withg:"Votes avec son groupe", solemn:"Scrutins solennels", whole:"Votes sur l’ensemble d’un texte", tooknote:"Ce n’est pas un taux de présence : la plupart des scrutins portent sur des amendements, et la moitié des scrutins ont réuni 130 votants ou moins, sur 577 députés.", ni:"Siège sans groupe : aucune majorité de groupe à comparer.", agree:"Accord avec chaque groupe", agreenote:"Part des votes de ce député identiques à la majorité du groupe.", speeches:"Interventions", profile:"Fiche officielle", read:"Lire dans le compte rendu", more:"Afficher plus", shorter:"interventions plus courtes non affichées", searchs:"Chercher dans ces interventions", diff:"Seulement les votes contraires à son groupe", committee:"Commission",
    seats:"Députés", unity:"Cohésion", unitynote:"Cohésion : part des votes identiques à la majorité du groupe. Le tableau ci-dessous indique combien de fois les majorités de deux groupes ont pris la même position.", pairs:"Fréquence des votes identiques entre groupes", choose:"Choisissez deux députés", same:"Même position", shared:"scrutins où les deux ont voté", differ:"Leurs désaccords", few:"Aucun scrutin en commun.", missing:"Introuvable", failed:"Les données n’ont pas pu être chargées. Ouvrez le site via un serveur web (voir README), pas comme un fichier.", loading:"Chargement…", foot:"Source : Assemblée nationale, données ouvertes, Licence Ouverte. Données au", proto:"Prototype indépendant, sans lien avec l’Assemblée nationale.", skip:"Aller au contenu",
    kinds:{whole:"Texte entier",censure:"Motion de censure",rejection:"Motion de rejet",amendment:"Amendement",subamendment:"Sous-amendement",article:"Article",part:"Partie du budget",statement:"Déclaration du Gouvernement",procedure:"Procédure",other:"Autre"} },
};
const TOPICS = { "Affaires culturelles et éducation":"Culture and education", "Affaires économiques":"Economic affairs", "Affaires étrangères":"Foreign affairs", "Affaires sociales":"Social affairs", "Défense":"Defence", "Développement durable":"Sustainable development", "Finances":"Finance", "Lois":"Law", "Commission spéciale":"Special committee" };
const MAIN = new Set(["whole", "censure", "statement", "part", "rejection"]);
const SITE = "https://www.assemblee-nationale.fr/dyn";
const PAGE = 30;
let lang = "fr";
try { lang = localStorage.getItem("fr-lang") || ("fr"); } catch { /* private window */ }
const t = (key) => T[lang][key];
const main = document.getElementById("main");
const cache = new Map();
let M = { people: {}, candidates: {}, parties: {}, groups: {} }, I, V, B, byNumber, dIndex;

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const num = (value) => value.toLocaleString(lang);
const pct = (part, whole) => whole ? `${(part / whole * 100).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %` : "–";
const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric" });
const fold = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'").toLowerCase();
const topic = (name) => name ? (lang === "en" && TOPICS[name] || name) : null;
const get = (name) => {
  if (!cache.has(name)) cache.set(name, fetch(`data/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json(); }).catch((error) => { cache.delete(name); throw error; }));
  return cache.get(name);
};
const vote = (row) => ({ n: row[0], day: row[1], method: row[2], kind: row[3], title: row[4][0].toUpperCase() + row[4].slice(1), ok: row[5], p: row[6], c: row[7], a: row[8], bill: row[9], how: row[10], needed: row[11] });
const person = (row) => ({ id: row[0], name: `${row[1]} ${row[2]}`, group: I.groups[row[3]], place: row[4], dep: row[5], circo: row[6], now: row[7] });
const dot = (group) => `<span class="dot" style="background:${esc(group.color || "#8d949a")}"></span>`;
const pill = (code) => `<span class="pill ${{ p: "yes", c: "no", a: "ab" }[code] || ""}">${t(code)}</span>`;
const outcome = (ok) => `<span class="pill ${ok ? "yes" : "no"}">${t(ok ? "adopted" : "rejected")}</span>`;
const link = (who) => `<a href="#/deputy/${who.id}">${esc(who.name)}</a>`;
const option = (value, label, chosen) => `<option value="${esc(value)}"${value === chosen ? " selected" : ""}>${esc(label)}</option>`;
const out = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

function tally(v) {
  // A motion of censure needs a fixed number of votes for; a full bar would look like a win.
  const sum = v.method === "MOC" ? Math.max(v.needed, v.p) : v.p + v.c + v.a || 1;
  return `<div><div class="tally" aria-hidden="true">${["p", "a", "c"].map((k) => `<i class="${k}" style="width:${v[k] / sum * 100}%"></i>`).join("")}</div>
    <div class="nums"><span>${t("p")} ${v.p}</span>${v.method === "MOC" ? `<span>${t("needed")} ${v.needed}</span>` : `<span>${t("a")} ${v.a}</span><span>${t("c")} ${v.c}</span>`}</div></div>`;
}
const voteItem = (v, extra = "") => `<li class="vote"><a href="#/vote/${v.n}" lang="fr">${esc(v.title)}</a>${tally(v)}
  <div class="meta">${extra}${outcome(v.ok)}<span>${day(v.day)}</span><span>${t("kinds")[v.kind]}</span>${B[v.bill]?.[2] ? `<span>${esc(topic(B[v.bill][2]))}</span>` : ""}</div></li>`;

function paged(target, rows, render, page = 0) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  target.innerHTML = rows.length ? `<ul class="list">${rows.slice(page * PAGE, (page + 1) * PAGE).map(render).join("")}</ul>
    ${pages > 1 ? `<div class="pager"><button type="button" data-to="${page - 1}"${page ? "" : " disabled"}>${t("prev")}</button><span>${t("page")} ${page + 1} ${t("of")} ${pages}</span><button type="button" data-to="${page + 1}"${page + 1 < pages ? "" : " disabled"}>${t("next")}</button></div>` : ""}` : `<p class="muted">${t("none")}</p>`;
  target.querySelectorAll("[data-to]").forEach((button) => button.addEventListener("click", () => { paged(target, rows, render, Number(button.dataset.to)); target.scrollIntoView(); }));
}

/* ---- pages ---- */
function votesPage(query) {
  const f = { q: query.get("q") || "", show: query.get("show") || "main", topic: query.get("topic") || "", result: query.get("result") || "", from: query.get("from") || "", to: query.get("to") || "", bill: query.get("bill") || "", sort: query.get("sort") || "" };
  const topics = [...new Set(Object.values(B).map((b) => b[2]).filter(Boolean))].sort((a, b) => topic(a).localeCompare(topic(b), lang));
  main.innerHTML = `<h1>${f.bill && B[f.bill] ? `<span lang="fr">${esc(B[f.bill][0])}</span>` : t("votes")}</h1>
    <form class="card filters"><label class="wide">${t("search")}<input name="q" type="search" value="${esc(f.q)}"></label>
      <label class="wide">${t("show")}<select name="show">${option("main", t("main"), f.show)}${option("all", t("all"), f.show)}${Object.entries(t("kinds")).map(([k, label]) => option(k, label, f.show)).join("")}</select></label>
      <label>${t("topic")}<select name="topic">${option("", t("any"), f.topic)}${topics.map((name) => option(name, topic(name), f.topic)).join("")}</select></label>
      <label>${t("result")}<select name="result">${option("", t("any"), f.result)}${option("1", t("adopted"), f.result)}${option("0", t("rejected"), f.result)}</select></label>
      <label>${t("from")}<input name="from" type="date" value="${esc(f.from)}" min="${I.first}" max="${I.last}"></label><label>${t("to")}<input name="to" type="date" value="${esc(f.to)}" min="${I.first}" max="${I.last}"></label>
      <label>&#8203;<select name="sort" aria-label="${t("newest")} / ${t("closest")}">${option("", t("newest"), f.sort)}${option("close", t("closest"), f.sort)}</select></label></form>
    <p id="count" class="muted" role="status"></p><div id="rows" class="card"></div>`;
  const form = main.querySelector("form");
  const run = () => {
    const now = Object.fromEntries(new FormData(form)); now.bill = f.bill;
    const words = fold(now.q).split(/\s+/).filter(Boolean);
    const rows = V.filter((v) => (now.show === "all" || (now.show === "main" ? MAIN.has(v.kind) : v.kind === now.show)) && (!now.topic || B[v.bill]?.[2] === now.topic) && (!now.result || String(v.ok) === now.result)
      && (!now.from || v.day >= now.from) && (!now.to || v.day <= now.to) && (!now.bill || v.bill === now.bill) && words.every((word) => v.folded.includes(word)));
    if (now.sort) rows.sort((a, b) => (a.method === "MOC") - (b.method === "MOC") || Math.abs(a.p - a.c) - Math.abs(b.p - b.c) || b.n - a.n);
    document.getElementById("count").textContent = `${num(rows.length)} ${t("found")}`;
    paged(document.getElementById("rows"), rows, (v) => voteItem(v));
    const kept = new URLSearchParams(Object.entries(now).filter(([key, value]) => value && !(key === "show" && value === "main")));
    history.replaceState(null, "", `#/votes${kept.size ? `?${kept}` : ""}`);
  };
  form.addEventListener("input", run); form.addEventListener("submit", (event) => { event.preventDefault(); run(); });
  run();
}

/** One dot per seat, groups side by side in their real order; colour is the position. */
function hemicycle(members, label) {
  const rows = 12, inner = 150, step = 17, total = members.length, seats = [];
  const length = Array.from({ length: rows }, (_, r) => inner + r * step), sum = length.reduce((a, b) => a + b);
  let left = total;
  length.forEach((radius, r) => { const n = r === rows - 1 ? left : Math.round(total * radius / sum); left -= n; for (let i = 0; i < n; i++) seats.push([Math.PI * (1 - (n > 1 ? i / (n - 1) : .5)), radius]); });
  seats.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const fill = { p: "#6f9fe3", c: "#e67c8a", a: "#8a7bc8" };
  return `<svg class="hemi" viewBox="0 0 700 358" role="img" aria-label="${esc(label)}">${members.map((m, i) => `<circle cx="${(350 + Math.cos(seats[i][0]) * seats[i][1]).toFixed(1)}" cy="${(348 - Math.sin(seats[i][0]) * seats[i][1]).toFixed(1)}" r="6" fill="${fill[m.pos] || "#fff"}" stroke="${esc(m.group.color || "#8d949a")}" stroke-width="2"><title>${esc(m.name)} (${esc(m.group.code)}): ${t(m.pos)}</title></circle>`).join("")}</svg>`;
}

async function votePage(id) {
  const v = byNumber.get(Number(id));
  if (!v) return missing();
  const still = visit(), d = (await get(`vote/${Math.floor((v.n - 1) / 100)}.json`))[v.n];
  if (!still()) return;
  const proxy = new Set(d.proxy);
  const everyone = [...d.pos].flatMap((pos, i) => pos === "." ? [] : [{ ...person(I.deputies[i]), i, pos, side: d.side.charCodeAt(i) - 65 }]).map((m) => ({ ...m, group: I.groups[m.side] })).sort((a, b) => a.side - b.side);
  const censure = v.method === "MOC";
  const rebels = everyone.filter((m) => I.groups[m.side].code !== "NI" && "pca".includes(m.pos) && d.lines[m.side] !== "." && m.pos !== d.lines[m.side]);
  const names = (list) => list.map((m) => `${link(m)}${proxy.has(m.i) ? ` <span class="muted">(${t("proxy")})</span>` : ""}`).join(", ");
  const bill = B[v.bill];
  main.innerHTML = `<div class="card"><div class="meta">${outcome(v.ok)}<span>${day(v.day)}</span><span>${t("kinds")[v.kind]}</span><span>n° ${v.n}</span></div><h1 lang="fr">${esc(v.title)}</h1>
      ${bill ? `<p>${t("bill")}${colon()} <a href="#/votes?show=all&bill=${encodeURIComponent(v.bill)}" lang="fr">${esc(bill[0])}</a>${v.how.startsWith("official") ? "" : `<br><span class="muted small">${t("linked")}</span>`}</p>` : ""}
      ${censure ? `<p class="note">${t("censure")}</p>` : ""}
      ${hemicycle(everyone, `${t("p")} ${v.p}, ${t("c")} ${v.c}, ${t("a")} ${v.a}`)}
      <div class="big">${(censure ? ["p"] : ["p", "c", "a"]).map((k) => `<div><b>${v[k]}</b><span class="key ${k}"></span>${t(k)}</div>`).join("")}${censure ? "" : `<div><b>${everyone.filter((m) => m.pos === "-").length}</b><span class="key n"></span>${t("-")}</div>`}<div><b>${d.needed ?? "–"}</b>${t("needed")}</div></div>
      <p class="small">${d.by ? `${t("by")}${colon()} <span lang="fr">${esc(d.by)}</span><br>` : ""}${out(`${SITE}/17/scrutins/${v.n}`, t("source"))}${d.record ? ` · ${out(`${SITE}/17/comptes-rendus/seance/${esc(d.record)}`, t("record"))}` : ""}${v.bill ? ` · ${out(`${SITE}/17/dossiers/${esc(v.bill)}`, t("bill"))}` : ""}</p></div>
    ${censure ? "" : `<section class="card"><h2>${t("rebels")} (${rebels.length})</h2>${rebels.length ? `<ul class="list">${rebels.map((m) => `<li class="meta">${dot(m.group)}${link(m)} <span>${esc(m.group.code)}</span> ${pill(m.pos)}</li>`).join("")}</ul>` : `<p class="muted">${t("none")}</p>`}</section>`}
    <section class="card"><h2>${t("bygroup")}</h2>${I.groups.map((group, g) => {
      const own = everyone.filter((m) => m.side === g);
      if (!own.length) return "";
      const count = (k) => own.filter((m) => m.pos === k).length;
      return `<details><summary>${dot(group)}${esc(group.code)} <span class="muted small">${["p", "c", "a", "-", "m", "x"].filter(count).map((k) => `${t(k)} ${count(k)}`).join(" · ")}</span> ${censure || group.code === "NI" ? "" : d.lines[g] === "." ? "" : pill(d.lines[g])}</summary>
        ${["p", "c", "a", "-", "x", "m"].filter(count).map((k) => `<p class="names"><strong>${t(k)}${colon()}</strong> ${names(own.filter((m) => m.pos === k))}</p>`).join("")}</details>`;
    }).join("")}</section>
    ${d.fix.length ? `<section class="card"><h2>${t("fix")} (${d.fix.length})</h2><p class="muted small">${t("fixnote")}</p><ul class="list">${d.fix.map(([i, pos]) => `<li class="meta">${link(person(I.deputies[i]))} ${pill(d.pos[i])} → ${t("meant")}${colon()} ${pill(pos)}</li>`).join("")}</ul></section>` : ""}`;
}

function deputiesPage(query) {
  const f = { q: query.get("q") || "", group: query.get("group") || "" };
  main.innerHTML = `<h1>${t("deputies")}</h1><form class="card filters"><label class="wide">${t("name")}<input name="q" type="search" value="${esc(f.q)}"></label>
    <label>${t("groups")}<select name="group">${option("", t("allgroups"), f.group)}${I.groups.map((g) => option(g.code, `${g.code} (${g.name})`, f.group)).join("")}</select></label></form><div id="rows"></div>`;
  const form = main.querySelector("form"), people = I.deputies.map(person);
  const run = () => {
    const now = Object.fromEntries(new FormData(form));
    const found = people.filter((p) => (!now.group || p.group.code === now.group) && fold(`${p.name} ${p.place}`).includes(fold(now.q)));
    document.getElementById("rows").innerHTML = [[1, "current"], [0, "former"]].map(([flag, title]) => { const list = found.filter((p) => p.now === flag);
      return list.length ? `<h2>${t(title)} (${list.length})</h2><ul class="people">${list.map((p) => `<li><a href="#/deputy/${p.id}">${face(p.name, p.group.color, "", M.people[p.id])}<span>${esc(p.name)}<small>${esc(p.group.code)} · ${esc(p.place)} (${esc(p.dep)})</small></span></a></li>`).join("")}</ul><br>` : ""; }).join("") || `<p class="muted">${t("none")}</p>`;
  };
  form.addEventListener("input", run); form.addEventListener("submit", (event) => event.preventDefault()); run();
}

async function deputyPage(id, tab) {
  if (!dIndex.has(id)) return missing();
  const still = visit(), p = person(I.deputies[dIndex.get(id)]), [d, photo] = await Promise.all([get(`deputy/${id}.json`), credit("people", id)]);
  if (!still()) return;
  const ni = p.group.code === "NI";
  const tabs = [["votes", t("votes")], ["figures", t("stats")], ["speeches", `${t("speeches")} (${num(d.speeches)})`]];
  if (d.tone) tabs.splice(2, 0, ["tone", t("tone")]);
  const at = tabs.some(([key]) => key === tab) ? tab : "votes";
  main.innerHTML = `<div class="card"><div class="cand-head">${face(p.name, p.group.color, "dsc-card-face big", M.people[id])}<div><h1>${esc(p.name)}</h1><p class="party">${logo(M.groups[p.group.code], p.group.code, p.group.color, "mid")}<span>${esc(p.group.name)}${p.now ? "" : ` · ${t("former")}`}</span></p></div></div>
      <p class="muted small">${esc(p.place)}, ${t("district")} ${esc(p.circo)}${d.committees.length ? ` · ${t("committee")}${lang === "fr" ? " " : ""}: ${esc(d.committees.map(topic).join(", "))}` : ""}<br>
      ${d.seats.map(([a, b, why]) => `${day(a)} – ${b ? day(b) : ""}${why ? ` (<span lang="fr">${esc(why)}</span>)` : ""}`).join("<br>")}</p>
      <div class="big"><div><b>${pct(d.stats.all.cast, d.stats.all.held)}</b>${t("took")}</div><div><b>${pct(d.stats.all.with, d.stats.all.led)}</b>${t("withg")}</div></div>
      <p class="muted small">${t("tooknote")}${d.stats.all.led ? "" : ` ${t("ni")}`}</p>
      <p class="small">${out(`${SITE}/deputes/${id}`, t("profile"))} · <a href="#/compare?a=${id}">${t("compare")}</a></p>${photo}</div>
    <nav class="tabs" aria-label="${esc(p.name)}">${tabs.map(([key, label]) => `<a href="#/deputy/${id}/${key}"${key === at ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav><div id="tab"></div>`;
  const box = document.getElementById("tab");
  if (at === "figures") {
    box.innerHTML = `<div class="card scroll"><h2>${t("stats")}</h2><table><thead><tr><th></th><th class="num">${t("took")}</th><th class="num">${t("withg")}</th></tr></thead><tbody>${[["all", t("all")], ["whole", t("whole")], ["solemn", t("solemn")]].map(([key, label]) => { const s = d.stats[key];
        return `<tr><th>${label}</th><td class="num">${pct(s.cast, s.held)}<br><span class="muted small">${num(s.cast)} / ${num(s.held)}</span></td><td class="num">${pct(s.with, s.led)}<br><span class="muted small">${num(s.with)} / ${num(s.led)}</span></td></tr>`; }).join("")}</tbody></table></div>
      <div class="card"><h2>${t("agree")}</h2><p class="muted small">${t("agreenote")}</p><table><tbody>${I.groups.map((g, i) => d.agreement[i][1] ? `<tr><th>${dot(g)}${esc(g.code)}</th><td><div class="tally" aria-hidden="true"><i style="width:${d.agreement[i][0] / d.agreement[i][1] * 100}%;background:var(--navy)"></i></div></td><td class="num">${pct(...d.agreement[i])}<br><span class="muted small">${num(d.agreement[i][0])} / ${num(d.agreement[i][1])}</span></td></tr>` : "").join("")}</tbody></table></div>`;
  } else if (at === "tone") {
    box.innerHTML = `<p class="note">${t("tonewarn")}</p>${d.tone.map((c) => `<section class="card"><h2>${place(c.context)}</h2><p class="muted small">${years(c)}</p>${toneBlock(c)}</section>`).join("")}<section class="card" id="attacks"></section>`;
    await attackCard(document.getElementById("attacks"), id);
  } else if (at === "speeches") {
    box.innerHTML = `<p class="muted">${t("loading")}</p>`;
    const speeches = await get(`speeches/${id}.json`);
    if (!box.isConnected) return;
    box.innerHTML = `<form class="card filters"><label class="wide">${t("searchs")}<input name="q" type="search"></label></form><p class="muted small">${num(d.short)} ${t("shorter")} (&lt; ${I.minWords})</p><div id="said"></div>`;
    const said = document.getElementById("said"), form = box.querySelector("form");
    const run = (shown = 10) => {
      const q = fold(form.elements.q.value.trim()), found = q ? speeches.filter((s) => fold(`${s[2] ?? ""} ${s[5]}`).includes(q)) : speeches;
      said.innerHTML = found.slice(0, shown).map(([when, record, debate, role, words, text, score]) => `<article class="card"><div class="meta">${score == null ? "" : `${chip(score)}`}<span>${day(when)}</span><span lang="fr">${esc(debate)}</span>${role ? `<span lang="fr">${esc(role)}</span>` : ""}</div>
        ${words > 120 ? `<details><summary lang="fr">${esc(text.slice(0, 260))}…</summary><p class="speech" lang="fr">${esc(text)}</p></details>` : `<p class="speech" lang="fr">${esc(text)}</p>`}<p class="small">${out(`${SITE}/17/comptes-rendus/seance/${esc(record)}`, t("read"))}</p></article>`).join("") || `<p class="muted">${t("none")}</p>`;
      if (found.length > shown) { said.insertAdjacentHTML("beforeend", `<button type="button" class="more">${t("more")} (${num(found.length - shown)})</button>`); said.lastChild.addEventListener("click", () => run(shown + 10)); }
    };
    let wait; form.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(run, 200); }); form.addEventListener("submit", (event) => event.preventDefault()); run();
  } else {
    box.innerHTML = `<form class="card filters"><label class="wide">${t("search")}<input name="q" type="search"></label><label class="wide">${t("show")}<select name="show">${option("main", t("main"), "main")}${option("all", t("all"), "main")}${ni ? "" : option("diff", t("diff"), "main")}</select></label></form><p id="count" class="muted" role="status"></p><div id="rows" class="card"></div>`;
    const form = box.querySelector("form");
    const run = () => {
      const now = Object.fromEntries(new FormData(form)), words = fold(now.q).split(/\s+/).filter(Boolean);
      const rows = V.filter((v) => { const i = v.n - 1, pos = d.pos[i];
        return pos !== "." && (now.show === "all" || (now.show === "main" ? MAIN.has(v.kind) : "pca".includes(pos) && d.lines[i] !== "." && d.lines[i] !== pos)) && words.every((word) => v.folded.includes(word)); });
      document.getElementById("count").textContent = `${num(rows.length)} ${t("found")}`;
      paged(document.getElementById("rows"), rows, (v) => voteItem(v, pill(d.pos[v.n - 1])));
    };
    form.addEventListener("input", run); form.addEventListener("submit", (event) => event.preventDefault()); run();
  }
}

const signed = toneValue;
const colon = () => lang === "fr" ? "\u00a0:" : ":";      // French puts a space before it
const verdict = (d, whom) => `${t(d.high < 0 ? "more_neg" : d.low > 0 ? "less_neg" : "unclear")} ${whom}`;
// Clearly apart from comparable speakers, but not in the same direction inside the same debates.
const topical = ({ peers: p, debate: d }) => d && ((p.high < 0 && d.high >= 0) || (p.low > 0 && d.low <= 0));
function toneBlock(c) {
  if (!c.peers) return `<p class="muted">${num(c.n)} ${t("scoredn")}. ${t("toofew")}.</p>`;
  const at = (value) => `${(value + 1) * 50}%`, gap = (d) => `${signed(d.diff)} <span class="muted">(${t("range")}${colon()} ${signed(d.low)} … ${signed(d.high)})</span>`;
  return `<div class="scale" aria-hidden="true"><i class="mid"></i><i class="them" style="left:${at(c.peers.mean)}"></i><i class="me" style="left:${at(c.mean)}"></i></div>
    <div class="nums"><span><i class="key me"></i>${t("person_")} ${chip(c.mean)}</span><span><i class="key them"></i>${t("peers_")} ${chip(c.peers.mean)}</span></div>
    <p><b>${verdict(c.peers, t({ opposition: "peersside", majority: "peersside", unaligned: "peersall" }[c.context.split("|")[3]] || "peersin"))}</b><br>${gap(c.peers)}${topical(c) ? `<br>${t("onlytopic")}` : ""}</p>
    ${c.debate ? `<p>${t("samedebate")}${colon()} ${gap(c.debate)} <span class="muted">· ${num(c.debate.debates)} ${t("debates")}</span></p>` : ""}
    <p class="muted small">${num(c.n)} ${t("scoredn")} · ${pct(c.neg, 1)} ${t("negs")} (${t("peers_").toLowerCase()} ${pct(c.peers.neg, 1)}) · ${t("scale")}</p>`;
}
const place = (context) => { const [chamber, job, term, side] = context.split("|"); return `${t("chamber")[chamber]}, ${t("job")[job]}${side ? ` ${t("side")[side]}` : ""}, ${lang === "fr" ? `${term}e ${t("termn")}` : `${t("termn")} ${term}`}${chamber === "Europarl" ? ` (${t("eu_only")})` : ""}`; };
const years = (c) => { const [a, b] = [c.from.slice(0, 4), c.to.slice(0, 4)]; return a === b ? a : `${a}–${b}`; };

/* Candidates, in the cards of the Discourse page. */
const contextRow = (c) => `<li><span>${place(c.context)}</span><span>${c.peers ? chip(c.mean) : ""}</span><small>${years(c)} · ${num(c.n)} ${t("scoredn")}${c.peers ? ` · ${t("peers_").toLowerCase()} ${toneValue(c.peers.mean)}` : ` · ${t("toofew").toLowerCase()}`}</small></li>`;
async function candidatesPage() {
  const still = visit(), data = await get("candidates.json"); if (!still()) return;
  const all = data.candidates.map((who, i) => ({ ...who, i })), spoke = all.filter((who) => who.contexts.length);
  main.innerHTML = `<div class="dsc-shell"><header class="dsc-head"><h1>${t("candidates")}</h1><span class="dsc-badge">${d_("badge")}</span><a href="#/about">${d_("how")}</a><p>${t("tonelead")}</p></header>
    <p class="note">${t("tonewarn")}</p>
    <ul class="cand-grid">${spoke.map((who) => `<li><article class="cmp-card dsc-card"><header class="dsc-card-who">${face(who.name, "#dbe1eb", "dsc-card-face large", M.candidates[who.name])}<div class="dsc-card-id"><a class="dsc-card-name" href="#/candidate/${who.i}">${esc(who.name)}</a><span class="dsc-card-meta">${esc(who.party)}</span></div>${logo(M.parties[who.party], "", "", "mid")}</header><ul class="cand-rows">${who.contexts.slice(0, 3).map(contextRow).join("")}${who.contexts.length > 3 ? `<li><small>+${who.contexts.length - 3}</small></li>` : ""}</ul></article></li>`).join("")}</ul>
    <p class="cand-text">${t("norecord")} ${all.filter((who) => !who.contexts.length).map((who) => esc(who.name)).join(", ")}.</p><p class="cand-text">${t("gaps")}</p><p class="cand-text">${t("provisional")}</p></div>`;
}

async function candidatePage(id) {
  const still = visit(), data = await get("candidates.json"), who = data.candidates[id], photo = who ? await credit("candidates", who.name) : "";
  if (!still()) return;
  if (!who) return missing();
  main.innerHTML = `<div class="dsc-shell"><p class="small"><a href="#/candidates">← ${t("candidates")}</a></p><header class="cand-head">${face(who.name, "#dbe1eb", "dsc-card-face big", M.candidates[who.name])}<div><h1>${esc(who.name)}</h1><p class="party">${logo(M.parties[who.party], "", "", "mid")}<span>${esc(who.party)}</span></p>${photo}</div></header><p class="note">${t("tonewarn")}</p>
    <div class="cand-contexts">${who.contexts.map((c) => `<section class="cand-context"><h2>${place(c.context)}</h2><p class="cand-text">${years(c)}</p>${toneBlock(c)}</section>`).join("")}<section class="cand-context" id="attacks" hidden></section></div>
    ${who.contexts.length ? `<form class="cand-bar"><input name="q" type="search" placeholder="${t("searchs")}" aria-label="${t("searchs")}"><select name="where" aria-label="${t("where")}">${option("", `${t("where")} : ${t("any").toLowerCase()}`, "")}${who.contexts.map((c, i) => option(String(i), `${place(c.context)}, ${years(c)}`, "")).join("")}</select><select name="sort" aria-label="${t("sort")}">${option("new", t("newest"), "new")}${option("neg", t("mostneg"), "new")}${option("pos", t("mostpos"), "new")}</select></form><div class="dsc-list" id="said"><p class="muted">${t("loading")}</p></div>` : `<p>${t("norecord")} ${esc(who.name)}.</p>`}</div>`;
  if (!who.contexts.length) return;
  attackCard(document.getElementById("attacks"), who.assembly).catch((error) => console.error(error));
  const said = document.getElementById("said"), form = main.querySelector("form"), speeches = (await get(`candidate/${id}.json`)).map((s, i) => ({ i, day: s[0], title: s[1], score: s[2], where: s[3], neg: s[4], pos: s[5], said: s[6] }));
  if (!said.isConnected) return;
  for (const s of speeches) s.folded = fold(`${s.title} ${s.said.map((one) => one[1]).join(" ")}`);
  wireSentences(said, async (i) => ({ list: speeches[i].said }));
  const run = (shown = 10) => {
    const now = Object.fromEntries(new FormData(form)), q = fold(now.q.trim());
    const found = speeches.filter((s) => (now.where === "" || s.where === +now.where) && (!q || s.folded.includes(q)));
    if (now.sort !== "new") found.sort((x, y) => now.sort === "neg" ? x.score - y.score : y.score - x.score);
    said.innerHTML = `<div class="dsc-feed-head"><div class="dsc-feed-count"><span><strong>${num(found.length)}</strong> ${d_("count")}</span></div></div>${found.slice(0, shown).map((s) => speechCard({ ...s, id: s.i, name: who.name, photo: M.candidates[who.name], href: "", color: "#dbe1eb", meta: `<span>${place(who.contexts[s.where].context)}</span><time datetime="${s.day}">${day(s.day)}</time>` })).join("") || `<p class="muted">${t("none")}</p>`}`;
    if (found.length > shown) { said.insertAdjacentHTML("beforeend", `<button type="button" class="more">${t("more")} (${num(found.length - shown)})</button>`); said.lastChild.addEventListener("click", () => run(shown + 10)); }
  };
  let wait; form.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(run, 200); }); form.addEventListener("submit", (event) => event.preventDefault()); run();
}

function groupsPage() {
  const real = I.groups.map((g, i) => ({ ...g, i })).filter((g) => g.code !== "NI");
  main.innerHTML = `<h1>${t("groups")}</h1><div class="card scroll"><table><thead><tr><th>${t("groups")}</th><th class="num">${t("seats")}</th><th class="num">${t("unity")}</th></tr></thead><tbody>${I.groups.map((g) => `<tr><td><span class="party">${logo(M.groups[g.code], g.code, g.color, "mid")}<span><a href="#/deputies?group=${encodeURIComponent(g.code)}">${esc(g.code)}</a> <span class="muted" lang="fr">${esc(g.name)}</span></span></span></td><td class="num">${g.seats}</td><td class="num">${g.unity == null ? "–" : pct(g.unity, 100)}</td></tr>`).join("")}</tbody></table><p class="muted small">${t("unitynote")}</p><p class="muted small">${t("logonote")}</p></div>
    <div class="card"><h2>${t("pairs")}</h2><div class="scroll"><table class="matrix"><thead><tr><th></th>${real.map((g) => `<th scope="col">${esc(g.code)}</th>`).join("")}</tr></thead><tbody>${real.map((g) => `<tr><th scope="row">${dot(g)}${esc(g.code)}</th>${real.map((o) => { const x = I.pairs[g.i][o.i]; if (!x) return "<td>–</td>"; const s = x[0] / x[1];
      return `<td style="background:rgba(22,57,128,${(s * .8).toFixed(2)});color:${s > .55 ? "#fff" : "#10182c"}" title="${num(x[0])} / ${num(x[1])}">${Math.round(s * 100)} %</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
}

async function comparePage(query) {
  const people = I.deputies.map(person), named = new Map(people.map((p) => [`${p.name} (${p.group.code}, ${p.dep}-${p.circo})`, p]));
  const label = (id) => [...named].find(([, p]) => p.id === id)?.[0] ?? "";
  main.innerHTML = `<h1>${t("compare")}</h1><form class="card filters">${["a", "b"].map((key) => `<label class="wide">${t("name")} ${key === "a" ? 1 : 2}<input name="${key}" list="names" value="${esc(label(query.get(key)))}" autocomplete="off"></label>`).join("")}<datalist id="names">${[...named.keys()].map((name) => `<option value="${esc(name)}">`).join("")}</datalist></form><div id="result"><p class="muted">${t("choose")}</p></div>`;
  const form = main.querySelector("form"), box = document.getElementById("result");
  const run = async () => {
    const [a, b] = ["a", "b"].map((key) => named.get(form.elements[key].value));
    if (!a || !b || a.id === b.id) { box.innerHTML = `<p class="muted">${t("choose")}</p>`; return; }
    const [x, y] = await Promise.all([a, b].map((p) => get(`deputy/${p.id}.json`)));
    if (!box.isConnected) return;
    history.replaceState(null, "", `#/compare?a=${a.id}&b=${b.id}`);
    const count = (list) => { const shared = list.filter((v) => v.method !== "MOC" && "pca".includes(x.pos[v.n - 1]) && "pca".includes(y.pos[v.n - 1])); return [shared.filter((v) => x.pos[v.n - 1] === y.pos[v.n - 1]).length, shared.length, shared.filter((v) => x.pos[v.n - 1] !== y.pos[v.n - 1])]; };
    const all = count(V), big = count(V.filter((v) => MAIN.has(v.kind)));
    box.innerHTML = all[1] ? `<div class="card"><h2>${dot(a.group)}${link(a)} · ${dot(b.group)}${link(b)}</h2><div class="big">${[[all, t("all")], [big, t("main")]].map(([s, name]) => `<div><b>${pct(s[0], s[1])}</b>${t("same")}<br><span class="muted small">${name}<br>${num(s[0])} / ${num(s[1])} ${t("shared")}</span></div>`).join("")}</div></div><h2>${t("differ")}</h2><div id="rows" class="card"></div>` : `<p class="muted">${t("few")}</p>`;
    if (all[1]) paged(document.getElementById("rows"), [...big[2], ...all[2].filter((v) => !MAIN.has(v.kind))], (v) => voteItem(v, `${esc(a.name)}${colon()} ${pill(x.pos[v.n - 1])} ${esc(b.name)}${colon()} ${pill(y.pos[v.n - 1])}`));
  };
  form.addEventListener("change", run); form.addEventListener("submit", (event) => { event.preventDefault(); run(); }); await run();
}

async function aboutPage() {
  const still = visit(), c = I.tone ? await get("candidates.json") : { scored: 0, prepared: 0 };
  if (!still()) return;
  const text = { en: [
    ["Where the data comes from", `Everything comes from the Assemblée nationale's open data: ${num(I.votes)} public roll calls from ${day(I.first)} to ${day(I.last)} with ${num(I.ballots)} individual ballots, the deputies' seats and groups, the bills and the verbatim record. Votes by show of hands leave no list of names and are not here.`],
    ["Did not vote", "The Assemblée does not publish who was absent. We take everyone who held a seat that day and subtract those who voted or whose office kept them from voting. A substitute counts from the day they took office. This is not attendance: a deputy may have been in committee or away on a mission."],
    ["Voted with their group", "The group's majority is the position most of its voting members took; a tie is no majority. We count how often a deputy's ballot matches it. Deputies without a group have no such figure."],
    ["Motions of censure", "Only votes for are recorded, so they count in none of the figures."],
    ["Proxies and corrections", "A ballot cast by proxy counts like any other and is marked. A correction announced after the vote is shown but does not change the ballot or the result."],
    ["Bills and committees", "The Assemblée names the bill for under half of the votes. For most others we find it by its title among the bills debated in the same sitting; checked against the official ones, this is right in 99.6 % of cases. Such links are marked. The committee is the one officially in charge of the bill, not a topic we chose."],
    ["Order of groups", "Left to right as they sit in the chamber, taken from the official seat numbers."],
    ["Tone: what the score is", "A language model trained on parliamentary sentences (XLM-R-ParlaSent) rates every sentence from very negative to very positive. A speech is the mean of its sentences, from −1 to +1; a person is the mean of their speeches of at least 50 words. The person chairing the sitting is left out."],
    ["Tone: what it cannot tell", "It does not separate hostility from a grim subject: in our check of 120 sentences, 34 of the 58 negative ones were about a topic and 24 were aimed at somebody. It also reads French as more negative than it is, so only compare French texts with each other. That check was made by an AI rater, blind to the scores; no human reader has validated it yet."],
    ["Clear attacks", "A second, separate measure on the Assembly's speeches. The network of the same language model, trained on about 2,500 sentences labelled by an AI, marks those that go after a person, a group or the government itself; criticism of a policy does not count. It reads in two steps: a first pass sets aside sentences unlikely to be attacks, a second looks harder at the rest. In a blind check of 142 marked sentences it had never seen, 112 were attacks (79%): 50 of 60 from the opposition, 37 of 52 from the government side, 25 of 30 from ministers. So about one marked sentence in five is wrong, and the measure misses more than half of all attacks. It may also miss them unevenly between sides, which is why sides are never ranked together. The checks were made by the same AI that labelled the training sentences. No French-speaking reader has checked any of this."],
    ["Tone: who is compared with whom", `Opposition members with opposition members, government-side members with government-side members and ministers with ministers, always in the same chamber and the same term. For the current Assembly and the EU Parliament we also compare inside the same debate on the same day, which takes out most of the subject. ${c.scored < c.prepared ? `Scored so far for the current Assembly: ${num(c.scored)} of ${num(c.prepared)} speeches, in random order.` : `All ${num(c.scored)} speeches of the current Assembly are scored.`} This matters: in the current Assembly the opposition averages −0.38 and the government side −0.22. A difference counts only if its 95 % range leaves out zero. With hundreds of deputies some will pass that by chance.`],
    ["Tone: who counts as opposition", "What each group declared to the Assembly. A group that declared itself neither opposition nor majority counts as government side. The Droite républicaine moved from opposition to minority group on 8 October 2024 and counts as government side from then on. The Senate publishes no such declarations, so a Senate group takes the side of its party at the Assembly; centrists and radicals are left out of both sides. Members without a declared side are set beside all members. The EU Parliament has no government side and is not split."],
    ["Candidates", "Assembly from June 2022, Senate from 2003, EU Parliament from July 2021 (speeches in French). In the Senate the comparison is a random sample of speeches by others. Speeches given as a minister and as a member are never mixed."]] ,
  fr: [
    ["D’où viennent les données", `Tout provient des données ouvertes de l’Assemblée nationale : ${num(I.votes)} scrutins publics du ${day(I.first)} au ${day(I.last)}, soit ${num(I.ballots)} votes individuels, les mandats et groupes des députés, les dossiers législatifs et le compte rendu intégral. Les votes à main levée ne laissent pas de liste de noms et ne figurent pas ici.`],
    ["N’a pas voté", "L’Assemblée ne publie pas les absences. Nous prenons tous les députés en fonction ce jour-là et retirons ceux qui ont voté ou que leur fonction empêchait de voter. Un suppléant compte à partir de sa prise de fonction. Ce n’est pas un taux de présence : un député peut être en commission ou en mission."],
    ["Votes avec son groupe", "La majorité du groupe est la position la plus fréquente parmi ses votants ; une égalité ne donne pas de majorité. Nous comptons les votes identiques. Les non-inscrits n’ont pas ce chiffre."],
    ["Motions de censure", "Seuls les votes pour sont enregistrés ; elles n’entrent dans aucun chiffre."],
    ["Délégations et mises au point", "Un vote par délégation compte comme les autres et est signalé. Une mise au point est affichée mais ne change ni le vote ni le résultat."],
    ["Dossiers et commissions", "L’Assemblée indique le dossier pour moins de la moitié des scrutins. Pour la plupart des autres, nous le retrouvons par son titre parmi les textes débattus à la même séance ; comparé aux liens officiels, c’est exact dans 99,6 % des cas. Ces liens sont signalés. La commission est celle saisie au fond, pas un thème choisi par nous."],
    ["Ordre des groupes", "De gauche à droite tels qu’ils siègent, d’après les numéros de place officiels."],
    ["Tonalité : ce qu’est la mesure", "Un modèle de langue entraîné sur des phrases parlementaires (XLM-R-ParlaSent) note chaque phrase de très négative à très positive. Une intervention est la moyenne de ses phrases, de −1 à +1 ; une personne est la moyenne de ses interventions d’au moins 50 mots. La présidence de séance est exclue."],
    ["Tonalité : ce qu’elle ne dit pas", "Elle ne sépare pas l’hostilité d’un sujet grave : sur 120 phrases vérifiées, 34 des 58 négatives portaient sur un sujet et 24 visaient quelqu’un. Le modèle lit aussi le français comme plus négatif qu’il n’est ; on ne compare donc que des textes français entre eux. Cette vérification a été faite par une IA, sans voir les notes ; aucun lecteur humain ne l’a encore validée."],
    ["Attaques nettes", "Une seconde mesure, distincte, sur les discours de l’Assemblée. Le réseau du même modèle de langue, entraîné sur environ 2 500 phrases annotées par une IA, signale celles qui s’en prennent à une personne, à un groupe ou au gouvernement lui-même ; critiquer une politique ne compte pas. La lecture se fait en deux temps : un premier passage écarte les phrases peu susceptibles d’être des attaques, un second examine les autres de plus près. Lors d’une vérification à l’aveugle de 142 phrases signalées qu’il n’avait jamais vues, 112 étaient des attaques (79 %) : 50 sur 60 dans l’opposition, 37 sur 52 dans le camp du gouvernement, 25 sur 30 chez les ministres. Environ une phrase signalée sur cinq l’est donc à tort, et plus de la moitié des attaques échappent à la mesure. Elles peuvent aussi lui échapper inégalement selon les camps : c’est pourquoi les camps ne sont jamais classés ensemble. Les vérifications ont été faites par la même IA que les annotations. Aucun lecteur francophone n’a vérifié ces résultats."],
    ["Tonalité : qui est comparé à qui", `L’opposition avec l’opposition, le camp du gouvernement avec le camp du gouvernement et les ministres entre eux, toujours dans la même chambre et la même législature. Pour l’Assemblée actuelle et le Parlement européen, nous comparons aussi au sein du même débat le même jour, ce qui neutralise l’essentiel du sujet. ${c.scored < c.prepared ? `Mesurées à ce jour pour l’Assemblée actuelle : ${num(c.scored)} interventions sur ${num(c.prepared)}, dans un ordre aléatoire.` : `Les ${num(c.scored)} interventions de l’Assemblée actuelle sont toutes mesurées.`} Cela compte : dans l’Assemblée actuelle, l’opposition est en moyenne à −0,38 et le camp du gouvernement à −0,22. Un écart n’est retenu que si son intervalle à 95 % exclut zéro. Parmi des centaines de députés, certains le passent par hasard.`],
    ["Tonalité : qui est dans l’opposition", "Ce que chaque groupe a déclaré à l’Assemblée. Un groupe minoritaire, qui ne s’est pas déclaré d’opposition, compte du côté du gouvernement. La Droite républicaine est passée de l’opposition à groupe minoritaire le 8 octobre 2024 et compte du côté du gouvernement depuis. Le Sénat ne publie pas ces déclarations : un groupe du Sénat prend donc le camp de son parti à l’Assemblée ; centristes et radicaux ne sont classés dans aucun camp. Les élus sans camp déclaré sont comparés à tous les parlementaires. Le Parlement européen n’a pas de camp du gouvernement et n’est pas divisé."],
    ["Candidats", "Assemblée depuis juin 2022, Sénat depuis 2003, Parlement européen depuis juillet 2021 (interventions en français). Au Sénat, la comparaison est un échantillon aléatoire d’interventions d’autres orateurs. Les interventions comme ministre et comme parlementaire ne sont jamais mélangées."]] }[lang];
  main.innerHTML = `<h1>${t("about")}</h1><div class="card">${text.map(([title, body]) => `<h2>${title}</h2><p>${body}</p>`).join("")}</div>`;
}
/** Who took the portrait, under the portrait itself. */
const credits = () => { if (!cache.has("credits")) cache.set("credits", fetch("credits.json").then((r) => r.ok ? r.json() : [])); return cache.get("credits"); };
const licence = ([, , , author, name, url, source]) => `${out(esc(source), esc(author))}, ${url ? out(esc(url), esc(name)) : esc(name)}`;
async function credit(kind, key) { const row = M[kind][key] && (await credits()).find((one) => one[0] === kind && one[1] === key); return row ? `<p class="muted credit">${t("photoby")}${lang === "fr" ? " " : ""}: ${licence(row)}</p>` : ""; }
async function creditsPage() {
  const still = visit(), rows = await credits(), named = (row) => row[0] === "people" ? (dIndex.has(row[1]) ? person(I.deputies[dIndex.get(row[1])]).name : row[1]) : row[1];
  const names = new Map((await get("discourse.json")).people.map((one) => [one[0], one[1]]));
  if (!still()) return;
  main.innerHTML = `<h1>${t("credits")}</h1><p>${t("creditlead")}</p><ul class="credits">${rows.map((row) => [names.get(row[1]) ?? named(row), row]).sort((a, b) => a[0].localeCompare(b[0], "fr")).map(([name, row]) => `<li><strong>${esc(name)}</strong> ${licence(row)}</li>`).join("")}</ul>`;
}
let visits = 0;
/** Call before waiting for data; the answer says whether the reader is still on that page. */
const visit = () => { const mine = visits; return () => mine === visits; };
const missing = () => { main.innerHTML = `<h1>${t("missing")}</h1>`; };

async function route() {
  visits++;
  const [path, search] = location.hash.replace(/^#\/?/, "").split("?"), [page = "", id = "", tab] = path.split("/"), query = new URLSearchParams(search);
  document.documentElement.lang = lang;
  document.querySelector(".skip").textContent = t("skip");
  document.querySelectorAll("[data-lang]").forEach((a) => a.toggleAttribute("aria-current", a.dataset.lang === lang));
  document.querySelector(".brand").textContent = t("brand");
  const at = { "": I.tone ? "discourse" : "votes", vote: "votes", deputy: "deputies", candidate: "candidates", speech: "discourse" }[page] ?? page;
  const links = [...(I.tone ? ["discourse", "ranking", "candidates"] : []), "votes", "deputies", "compare", "groups", "about"].map((key) => `<a href="#/${key}"${key === at ? ' aria-current="page"' : ""}>${t(key)}</a>`).join("");
  document.getElementById("nav").innerHTML = links;
  main.className = ["discourse", "ranking", "candidates"].includes(at) ? "dsc-main" : "";
  document.getElementById("foot").innerHTML = `${t("foot")} ${day(I.snapshot)}. ${t("proto")} <a href="#/credits">${t("credits")}</a>`;
  await ({ "": () => I.tone ? discoursePage(query) : votesPage(query), discourse: () => discoursePage(query), votes: () => votesPage(query), vote: () => votePage(id), deputies: () => deputiesPage(query), deputy: () => deputyPage(id, tab), candidates: candidatesPage, candidate: () => candidatePage(id), groups: groupsPage, compare: () => comparePage(query), about: aboutPage, credits: creditsPage, ranking: () => rankingPage(query), speech: () => speechPage(id, tab) }[page] ?? missing)();
  document.title = `${main.querySelector("h1")?.textContent ?? ""} · ${t("brand")}`;
}
function keepFocus() {
  const from = document.activeElement, mark = from && main.contains(from) && from !== main ? [from.tagName, from.className, from.textContent] : null;
  return () => { if (mark && !main.contains(document.activeElement)) [...main.querySelectorAll(mark[0])].find((one) => one.className === mark[1] && one.textContent === mark[2])?.focus({ preventScroll: true }); };
}
const go = () => route().catch((error) => { console.error(error); main.innerHTML = `<p class="note">${t("failed")}</p>`; });

document.querySelectorAll("[data-lang]").forEach((a) => a.addEventListener("click", (event) => { event.preventDefault(); lang = a.dataset.lang; try { localStorage.setItem("fr-lang", lang); } catch { /* private window */ } go(); }));
document.querySelector(".skip").addEventListener("click", (event) => { event.preventDefault(); main.focus(); });
// The Discourse page changes in place: only another page number goes back to the top of the list, not the page.
addEventListener("hashchange", ({ oldURL, newURL }) => {
  const [from, to] = [oldURL, newURL].map((url) => { const [path, search] = (url.split("#")[1] ?? "").replace(/^\//, "").split("?"); return { path: path || "discourse", page: new URLSearchParams(search).get("page") }; });
  const refocus = keepFocus(), still = () => location.href === newURL || location.href.split("?")[0] === newURL.split("?")[0];
  go().then(() => { if (!still()) return; if (from.path === to.path) refocus(); else main.focus({ preventScroll: true }); if (from.path === "ranking" && to.path === "ranking") return; if (from.path !== "discourse" || to.path !== "discourse") scrollTo(0, 0); else if (to.page && from.page !== to.page) document.querySelector(".reading")?.scrollIntoView({ block: "start" }); });
});
const images = fetch("images.json").then((r) => r.ok ? r.json() : M).catch(() => M);
Promise.all([...["index.json", "votes.json", "bills.json"].map(get), images]).then(([index, votes, bills, pictures]) => {
  M = pictures;
  I = index; B = bills; V = votes.map(vote).reverse(); V.forEach((v) => { v.folded = fold(`${v.title} ${B[v.bill]?.[0] ?? ""}`); });
  byNumber = new Map(V.map((v) => [v.n, v])); dIndex = new Map(I.deputies.map((row, i) => [row[0], i]));
  return go();
}).catch((error) => { console.error(error); main.innerHTML = `<p class="note">${t("failed")}</p>`; });
