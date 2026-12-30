/* Ranking: whose words are the most negative and the most positive, over every debate.
   One line per person and role, as in the rest of the site: speeches as a minister and as a member are never mixed. */
const R_ = {
  en: { h1:"Most negative, most positive", lead:"Who uses the most negative and the most positive words in the chamber, over every debate since July 2024.", all:"Everyone",
    by:{ tone:"Average tone", gap:"Compared with their own side", attacks:"Attacks" },
    bynote:{ tone:"Average tone of a person's speeches, from −1 to +1.", gap:"Each speech is set against what others on the same side said in the same debate on the same day. −0.20 means 0.20 more negative than them. This takes out most of the subject, and the fact that opposing calls for harsher words.", attacks:"How many of a person's sentences clearly attack a person, a group or the government itself: lying, bad faith, incompetence, contempt, insults. Criticising a policy does not count, however harsh. Each side is ranked on its own, because the measure may not work equally well for each. Only people with at least 5 marked sentences are listed." },
    att:"Most clear attacks", per:"per 100 sentences", found:"{n} clear attacks", sideAvg:"Average for this side: {v} per 100 sentences.", readAtt:"Speeches with most attacks",
    noteAtt:"Experimental. In a blind check of 142 sentences marked as clear attacks, 112 were (79%): 50 of 60 from the opposition, 37 of 52 from the government side, 25 of 30 from ministers. So about one in five is wrong, and more than half of all attacks are missed. The check was made by an AI, not by a French-speaking reader. Read the sentences before drawing a conclusion.",
    neg:"Most negative words", pos:"Most positive words", negGap:"More negative than their side", posGap:"More positive than their side", more:"Show more", worst:"Most negative speeches", best:"Most positive speeches", vs:"vs their side in the same debates", none:"too few to compare",
    note:"This ranks words, not people. Negative words are not always hostile: describing a war, a crime or poverty also scores negative. Read the speeches before drawing a conclusion. A language model gives the scores and no French-speaking reader has checked them yet.",
    foot:"{n} people with at least {min} speeches of 50 words or more in that role; {below} spoke less and are not ranked. The range after each value is its 95% margin: two people whose ranges overlap may well be level. Somebody who has been both a minister and a member can appear twice.", debate:"For one debate only: choose it under Speeches, then open the Deputies tab.", link:"See the ranking over all debates", csv:"Download this table (CSV)", profile:"Clear attacks on others", few:"Fewer than {min} speeches in this role: too few for a figure.", nothing:"No speech of the current Assembly in the data.", rankLink:"See the ranking" },
  fr: { h1:"Les plus négatifs, les plus positifs", lead:"Qui emploie les mots les plus négatifs et les plus positifs dans l’hémicycle, tous débats confondus depuis juillet 2024.", all:"Tous",
    by:{ tone:"Ton moyen", gap:"Par rapport à son camp", attacks:"Attaques" },
    bynote:{ tone:"Ton moyen des discours d’une personne, de −1 à +1.", gap:"Chaque discours est comparé à ceux des autres membres du même camp, dans le même débat, le même jour. −0,20 signifie 0,20 plus négatif qu’eux. Cela neutralise l’essentiel du sujet, et le fait que s’opposer appelle des mots plus durs.", attacks:"Part des phrases d’une personne qui attaquent nettement une personne, un groupe ou le gouvernement lui-même : mensonge, mauvaise foi, incompétence, mépris, insulte. Critiquer une politique ne compte pas, même durement. Chaque camp est classé séparément, car la mesure ne fonctionne peut-être pas aussi bien pour chacun. Seules les personnes ayant au moins 5 phrases signalées figurent dans la liste." },
    att:"Le plus d’attaques nettes", per:"pour 100 phrases", found:"{n} attaques nettes", sideAvg:"Moyenne de ce camp : {v} pour 100 phrases.", readAtt:"Discours contenant le plus d’attaques",
    noteAtt:"Expérimental. Sur 142 phrases signalées comme attaques nettes et vérifiées à l’aveugle, 112 en étaient (79 %) : 50 sur 60 dans l’opposition, 37 sur 52 dans le camp du gouvernement, 25 sur 30 chez les ministres. Environ une sur cinq est donc signalée à tort, et plus de la moitié des attaques échappent à la mesure. La vérification a été faite par une IA, pas par un lecteur francophone. Lisez les phrases avant de conclure.",
    neg:"Mots les plus négatifs", pos:"Mots les plus positifs", negGap:"Plus négatifs que leur camp", posGap:"Plus positifs que leur camp", more:"Afficher plus", worst:"Discours les plus négatifs", best:"Discours les plus positifs", vs:"face à son camp dans les mêmes débats", none:"trop peu pour comparer",
    note:"Ce classement porte sur des mots, pas sur des personnes. Des mots négatifs ne sont pas toujours hostiles : décrire une guerre, un crime ou la pauvreté donne aussi une valeur négative. Lisez les discours avant de conclure. Les valeurs viennent d’un modèle de langue et aucun lecteur francophone ne les a encore vérifiées.",
    foot:"{n} personnes comptant au moins {min} discours de 50 mots ou plus dans cette fonction ; {below} se sont moins exprimées et ne sont pas classées. L’intervalle après chaque valeur est sa marge à 95 % : deux personnes dont les intervalles se chevauchent peuvent être à égalité. Une personne qui a été ministre et parlementaire peut figurer deux fois.", debate:"Pour un seul débat : choisissez-le dans Discours, puis ouvrez l’onglet Députés.", link:"Voir le classement sur tous les débats", csv:"Télécharger ce tableau (CSV)", profile:"Attaques nettes contre d’autres", few:"Moins de {min} discours dans cette fonction : trop peu pour un chiffre.", nothing:"Aucun discours de l’Assemblée actuelle dans les données.", rankLink:"Voir le classement" },
};
const r_ = (key) => R_[lang][key];
const RANK_MIN = 20, RANK_SHOWN = 10, RANK_OTHERS = 3, RANK_ATTACKS = 5;     // about one marked sentence in five is wrong: below five, a rank would mean little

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
    // attacks per 100 sentences; the margin treats the speech, not the sentence, as the unit
    const said = rows.reduce((a, r) => a + r.said, 0), attacks = rows.reduce((a, r) => a + r.attacks, 0), rate = attacks / said, k = rows.length;
    const half = k > 1 ? 1.96 * Math.sqrt(rows.reduce((a, r) => a + (r.attacks - rate * r.said) ** 2, 0) * k / (k - 1)) / said : 0;
    return { attacks, said, rate: { n: k, mean: 100 * rate, low: Math.max(0, 100 * (rate - half)), high: 100 * (rate + half) }, person: rows[0].person, side: rows[0].side, group: rows[0].group, tone: spread(rows.map((r) => r.score)), gap: gaps.length >= RANK_MIN ? spread(gaps) : null };
  });
}

async function rankingPage(query) {
  if (!feed) main.innerHTML = `<p class="muted">${t("loading")}</p>`;
  const still = visit(), F = await loadFeed();
  if (!still()) return;
  const by = ["gap", "attacks"].includes(query.get("by")) ? query.get("by") : "tone", hostile = by === "attacks", key = hostile ? "rate" : by, side = ["opposition", "majority", "government"].includes(query.get("side")) ? query.get("side") : hostile ? "opposition" : "", shown = Math.max(RANK_SHOWN, +query.get("n") || 0);
  const href = (changes) => { const next = new URLSearchParams(Object.entries({ side, by: by === "tone" ? "" : by, n: "", ...changes }).filter(([, value]) => value)); return `#/ranking${next.size ? `?${next}` : ""}`.replace(/&/g, "&amp;"); };
  const inSide = rankPeople(F).filter((p) => !side || p.side === side), list = inSide.filter((p) => p.tone.n >= RANK_MIN && p[key] && (!hostile || p.attacks >= RANK_ATTACKS)).sort((a, b) => hostile ? b.rate.mean - a.rate.mean : a[by].mean - b[by].mean);
  const one = (value) => value.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const most = hostile ? list.length : Math.floor(list.length / 2), each = Math.min(shown, most);
  const line = (sort) => (p, i) => { const [id, name, isDeputy] = F.people[p.person], code = p.group >= 0 ? I.groups[p.group].code : "";
    return `<li><span class="rank-n">${i + 1}</span>${face(name, groupColor(p.group), "", M.people[id])}<div class="rank-who">${isDeputy ? `<a class="dsc-card-name" href="#/deputy/${id}/tone">${esc(name)}</a>` : `<span class="dsc-card-name">${esc(name)}</span>`}<span class="dsc-card-meta"><span class="dsc-card-group">${code && M.groups[code] ? logo(M.groups[code]) : ""}${esc(groupName(p.group))}</span>${p.side === "government" ? "" : `<span>${d_("side")[p.side]}</span>`}<span>${speeches_(p.tone.n)}</span></span>
      <a class="rank-read" href="#/discourse?person=${personKey(F, p.person)}&amp;side=${p.side}&amp;sort=${sort}">${r_(hostile ? "readAtt" : sort === "most_negative" ? "worst" : "best")}</a></div>
      <div class="rank-value">${hostile ? `<b>${one(p.rate.mean)}</b><small>${r_("per")}</small><span class="dsc-interval">${fill(d_("to_"), { low: one(p.rate.low), high: one(p.rate.high) })}</span><small>${p.attacks === 1 ? d_("attacks1") : fill(r_("found"), { n: num(p.attacks) })}</small></div></li>` : `${by === "tone" ? chip(p.tone.mean) : `<b>${toneValue(p.gap.mean)}</b>`}${interval(p[by])}<small>${by === "gap" ? `${d_("band")[bandOf(p.tone.mean)]} ${toneValue(p.tone.mean)}` : p.gap ? `${toneValue(p.gap.mean)} ${r_("vs")}` : r_("none")}</small></div></li>`}`; };
  const pill = (text, changes, on) => `<a class="dsc-pill" href="${href(changes)}"${on ? ' aria-current="true"' : ""}>${text}</a>`;
  main.innerHTML = `<div class="dsc-shell"><header class="dsc-head"><h1>${r_("h1")}</h1><span class="dsc-badge">${d_("badge")}</span><a href="#/about">${d_("how")}</a><p>${r_("lead")}</p></header><p class="note">${r_(hostile ? "noteAtt" : "note")}</p>
    <nav class="dsc-tabs">${["tone", "gap", "attacks"].map((key) => `<a href="${href({ by: key === "tone" ? "" : key })}"${key === by ? ' aria-current="page"' : ""}>${r_("by")[key]}</a>`).join("")}</nav>
    <div class="dsc-finder-row"><nav class="dsc-pills">${hostile ? "" : pill(r_("all"), { side: "" }, !side)}${["opposition", "majority", "government"].map((key) => pill(d_("side")[key], { side: key }, side === key)).join("")}</nav></div><p class="cand-text rank-by">${r_("bynote")[by]}${hostile ? ` ${fill(r_("sideAvg"), { v: one(100 * inSide.reduce((a, p) => a + p.attacks, 0) / inSide.reduce((a, p) => a + p.said, 0)) })}` : ""}</p>
    ${hostile ? `<div class="rank-one"><h2 class="dsc-mep-h dsc-negative">${r_("att")}</h2><div class="rank-lists" style="display:block"><ol>${list.slice(0, each).map(line("most_attacks")).join("")}</ol></div></div>` : `<div class="rank-lists"><section><h2 class="dsc-mep-h dsc-negative">${r_(by === "gap" ? "negGap" : "neg")}</h2><ol>${list.slice(0, each).map(line("most_negative")).join("")}</ol></section>
      <section><h2 class="dsc-mep-h dsc-positive">${r_(by === "gap" ? "posGap" : "pos")}</h2><ol>${list.slice(list.length - each).reverse().map(line("most_positive")).join("")}</ol></section></div>`}
    ${each < most ? `<p><a class="deb-more" href="${href({ n: String(shown + 20) })}">${r_("more")}</a></p>` : ""}
    <p><button type="button" class="more" id="csv">${r_("csv")}</button></p>
    <p class="dsc-foot">${fill(r_("foot"), { n: num(inSide.filter((p) => p.tone.n >= RANK_MIN).length), min: RANK_MIN, below: num(inSide.filter((p) => p.tone.n < RANK_MIN).length) })}</p><p class="dsc-foot">${r_("debate")}</p></div>`;
  document.getElementById("csv").addEventListener("click", () => {
    const rows = [["rank", "name", "group", "side", "speeches", "sentences", "tone", "tone_low", "tone_high", "gap_to_own_side", "gap_low", "gap_high", "clear_attacks", "attacks_per_100_sentences", "attacks_low", "attacks_high"],
      ...list.map((p, i) => [i + 1, F.people[p.person][1], groupName(p.group), p.side, p.tone.n, p.said, ...[p.tone.mean, p.tone.low, p.tone.high, p.gap?.mean, p.gap?.low, p.gap?.high].map((v) => v?.toFixed(3) ?? ""), p.attacks, ...[p.rate.mean, p.rate.low, p.rate.high].map((v) => v.toFixed(2))])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((row) => row.map((v) => /[",;\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = `assemblee-${by}${side ? `-${side}` : ""}-${I.snapshot}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

/** Clear attacks of one person beside their own side, on a deputy's or a candidate's page. */
async function attackCard(box, id) {
  if (!box) return;
  const F = await loadFeed(), number = F.people.findIndex(([one]) => one === id);
  if (!box.isConnected) return;
  const all = rankPeople(F), mine = number < 0 ? [] : all.filter((p) => p.person === number && p.side !== "unaligned").sort((a, b) => b.tone.n - a.tone.n);
  if (!mine.length) { box.remove(); return; }
  const one = (value) => value.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  box.hidden = false;
  box.innerHTML = `<h2>${r_("profile")}</h2>${mine.map((p) => { const own = all.filter((q) => q.side === p.side), mean = 100 * own.reduce((a, q) => a + q.attacks, 0) / own.reduce((a, q) => a + q.said, 0), title = `${d_("side")[p.side]}, ${speeches_(p.tone.n)}`;
    return p.tone.n < RANK_MIN ? `<p>${title}<br><span class="muted">${fill(r_("few"), { min: RANK_MIN })}</span></p>` : `<p>${title}<br><b class="attack-rate">${one(p.rate.mean)}</b> ${r_("per")} <span class="dsc-interval">${fill(d_("to_"), { low: one(p.rate.low), high: one(p.rate.high) })}</span><br><span class="muted">${fill(r_("sideAvg"), { v: one(mean) })}</span>${p.attacks ? ` <a href="#/discourse?person=${personKey(F, p.person)}&amp;side=${p.side}&amp;sort=most_attacks">${r_("readAtt")}</a>` : ""}</p>`; }).join("")}<p class="muted small">${r_("noteAtt")} <a href="#/ranking?by=attacks">${r_("rankLink")}</a></p>`;
}
