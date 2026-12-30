/* Ranking: whose words are the most negative and the most positive, over every debate.
   One line per person and role, as in the rest of the site: speeches as a minister and as a member are never mixed. */
const R_ = {
  en: { h1:"Most negative, most positive", lead:"Who uses the most negative and the most positive words in the chamber, over every debate since July 2024.", all:"Everyone",
    by:{ tone:"Average tone", gap:"Compared with their own side" },
    bynote:{ tone:"Average tone of a person's speeches, from −1 to +1.", gap:"Each speech is set against what others on the same side said in the same debate on the same day. −0.20 means 0.20 more negative than them. This takes out most of the subject, and the fact that opposing calls for harsher words." },
    neg:"Most negative words", pos:"Most positive words", negGap:"More negative than their side", posGap:"More positive than their side", more:"Show more", worst:"Most negative speeches", best:"Most positive speeches", vs:"vs their side in the same debates", none:"too few to compare",
    note:"This ranks words, not people. Negative words are not always hostile: describing a war, a crime or poverty also scores negative. Read the speeches before drawing a conclusion. A language model gives the scores and no French-speaking reader has checked them yet.",
    foot:"{n} people with at least {min} speeches of 50 words or more in that role; {below} spoke less and are not ranked. The range after each value is its 95% margin: two people whose ranges overlap may well be level. Somebody who has been both a minister and a member can appear twice.", debate:"For one debate only: choose it under Speeches, then open the Deputies tab.", link:"See the ranking over all debates" },
  fr: { h1:"Les plus négatifs, les plus positifs", lead:"Qui emploie les mots les plus négatifs et les plus positifs dans l’hémicycle, tous débats confondus depuis juillet 2024.", all:"Tous",
    by:{ tone:"Ton moyen", gap:"Par rapport à son camp" },
    bynote:{ tone:"Ton moyen des discours d’une personne, de −1 à +1.", gap:"Chaque discours est comparé à ceux des autres membres du même camp, dans le même débat, le même jour. −0,20 signifie 0,20 plus négatif qu’eux. Cela neutralise l’essentiel du sujet, et le fait que s’opposer appelle des mots plus durs." },
    neg:"Mots les plus négatifs", pos:"Mots les plus positifs", negGap:"Plus négatifs que leur camp", posGap:"Plus positifs que leur camp", more:"Afficher plus", worst:"Discours les plus négatifs", best:"Discours les plus positifs", vs:"face à son camp dans les mêmes débats", none:"trop peu pour comparer",
    note:"Ce classement porte sur des mots, pas sur des personnes. Des mots négatifs ne sont pas toujours hostiles : décrire une guerre, un crime ou la pauvreté donne aussi une valeur négative. Lisez les discours avant de conclure. Les valeurs viennent d’un modèle de langue et aucun lecteur francophone ne les a encore vérifiées.",
    foot:"{n} personnes comptant au moins {min} discours de 50 mots ou plus dans cette fonction ; {below} se sont moins exprimées et ne sont pas classées. L’intervalle après chaque valeur est sa marge à 95 % : deux personnes dont les intervalles se chevauchent peuvent être à égalité. Une personne qui a été ministre et parlementaire peut figurer deux fois.", debate:"Pour un seul débat : choisissez-le dans Discours, puis ouvrez l’onglet Députés.", link:"Voir le classement sur tous les débats" },
};
const r_ = (key) => R_[lang][key];
const RANK_MIN = 20, RANK_SHOWN = 10, RANK_OTHERS = 3;

let ranked;     // built once: [{ person, side, group, tone, gap }]
function rankPeople(F) {
  if (ranked) return ranked;
  const add = (map, key, make) => { if (!map.has(key)) map.set(key, make()); return map.get(key); };
  const people = new Map(), debates = new Map();
  for (const r of F.rows) {
    add(people, `${r.person}|${r.side}`, () => []).push(r);
    if (r.topic < 0) continue;
    const all = add(debates, `${r.day}|${r.topic}|${r.side}`, () => ({ n: 0, sum: 0, by: new Map() })), own = add(all.by, r.person, () => ({ n: 0, sum: 0 }));
    all.n++; all.sum += r.score; own.n++; own.sum += r.score;
  }
  const spread = (values) => { const n = values.length, mean = values.reduce((a, b) => a + b, 0) / n, half = n > 1 ? 1.96 * Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) / n) : 0; return { n, mean, low: mean - half, high: mean + half }; };
  return ranked = [...people.values()].map((rows) => {
    const gaps = [];
    for (const r of rows) {
      const all = r.topic >= 0 && debates.get(`${r.day}|${r.topic}|${r.side}`), own = all && all.by.get(r.person);
      if (all && all.n - own.n >= RANK_OTHERS) gaps.push(r.score - (all.sum - own.sum) / (all.n - own.n));
    }
    return { person: rows[0].person, side: rows[0].side, group: rows[0].group, tone: spread(rows.map((r) => r.score)), gap: gaps.length >= RANK_MIN ? spread(gaps) : null };
  });
}

async function rankingPage(query) {
  if (!feed) main.innerHTML = `<p class="muted">${t("loading")}</p>`;
  const F = await loadFeed();
  if (!location.hash.startsWith("#/ranking")) return;
  const side = ["opposition", "majority", "government"].includes(query.get("side")) ? query.get("side") : "", by = query.get("by") === "gap" ? "gap" : "tone", shown = Math.max(RANK_SHOWN, +query.get("n") || 0);
  const href = (changes) => { const next = new URLSearchParams(Object.entries({ side, by: by === "gap" ? by : "", n: "", ...changes }).filter(([, value]) => value)); return `#/ranking${next.size ? `?${next}` : ""}`.replace(/&/g, "&amp;"); };
  const inSide = rankPeople(F).filter((p) => !side || p.side === side), list = inSide.filter((p) => p.tone.n >= RANK_MIN && p[by]).sort((a, b) => a[by].mean - b[by].mean);
  const most = Math.floor(list.length / 2), each = Math.min(shown, most);
  const line = (sort) => (p, i) => { const [id, name, isDeputy] = F.people[p.person], code = p.group >= 0 ? I.groups[p.group].code : "";
    return `<li><span class="rank-n">${i + 1}</span>${face(name, groupColor(p.group), "", M.people[id])}<div class="rank-who">${isDeputy ? `<a class="dsc-card-name" href="#/deputy/${id}/tone">${esc(name)}</a>` : `<span class="dsc-card-name">${esc(name)}</span>`}<span class="dsc-card-meta"><span class="dsc-card-group">${code && M.groups[code] ? logo(M.groups[code]) : ""}${esc(groupName(p.group))}</span>${p.side === "government" ? "" : `<span>${d_("side")[p.side]}</span>`}<span>${speeches_(p.tone.n)}</span></span>
      <a class="rank-read" href="#/discourse?person=${p.person}&amp;side=${p.side}&amp;sort=${sort}">${r_(sort === "most_negative" ? "worst" : "best")}</a></div>
      <div class="rank-value">${by === "tone" ? chip(p.tone.mean) : `<b>${toneValue(p.gap.mean)}</b>`}${interval(p[by])}<small>${by === "gap" ? `${d_("band")[bandOf(p.tone.mean)]} ${toneValue(p.tone.mean)}` : p.gap ? `${toneValue(p.gap.mean)} ${r_("vs")}` : r_("none")}</small></div></li>`; };
  const pill = (text, changes, on) => `<a class="dsc-pill" href="${href(changes)}"${on ? ' aria-current="true"' : ""}>${text}</a>`;
  main.innerHTML = `<div class="dsc-shell"><header class="dsc-head"><h1>${r_("h1")}</h1><span class="dsc-badge">${d_("badge")}</span><a href="#/about">${d_("how")}</a><p>${r_("lead")}</p></header><p class="note">${r_("note")}</p>
    <nav class="dsc-tabs">${["tone", "gap"].map((key) => `<a href="${href({ by: key === "gap" ? key : "" })}"${key === by ? ' aria-current="page"' : ""}>${r_("by")[key]}</a>`).join("")}</nav>
    <div class="dsc-finder-row"><nav class="dsc-pills">${pill(r_("all"), { side: "" }, !side)}${["opposition", "majority", "government"].map((key) => pill(d_("side")[key], { side: key }, side === key)).join("")}</nav></div><p class="cand-text rank-by">${r_("bynote")[by]}</p>
    <div class="rank-lists"><section><h2 class="dsc-mep-h dsc-negative">${r_(by === "gap" ? "negGap" : "neg")}</h2><ol>${list.slice(0, each).map(line("most_negative")).join("")}</ol></section>
      <section><h2 class="dsc-mep-h dsc-positive">${r_(by === "gap" ? "posGap" : "pos")}</h2><ol>${list.slice(list.length - each).reverse().map(line("most_positive")).join("")}</ol></section></div>
    ${each < most ? `<p><a class="deb-more" href="${href({ n: String(shown + 20) })}">${r_("more")}</a></p>` : ""}
    <p class="dsc-foot">${fill(r_("foot"), { n: num(list.length), min: RANK_MIN, below: num(inSide.length - list.length) })}</p><p class="dsc-foot">${r_("debate")}</p></div>`;
}
