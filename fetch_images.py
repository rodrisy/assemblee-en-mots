"""Freely licensed portraits and party logos from Wikimedia Commons, with their credits.

    python3.12 fetch_images.py            # resumable; one request at a time, waits when asked to
    python3.12 fetch_images.py frame      # then: find the faces (macOS), refetch wide shots larger, centre the circles
Writes web/img/*, web/images.json (who has which file) and web/credits.json (author, licence, source).
Deputies are matched on the Assembly's own id (Wikidata P4123), never on a name. Candidates and
parties are listed by hand below. The Assembly's own portraits are not covered by its open licence.
"""
import html, json, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
IMG, UA = HERE / "web/img", {"User-Agent": "image-licence-check/0.1"}
WIDTH = 250
FREE = re.compile(r"^(CC0|CC BY(-SA)? \d|Public domain|Licence Ouverte|Attribution|European Parliament)")
# name on the site -> Wikidata item, each checked against its description on 30 Dec 2026
CANDIDATES = {"Nathalie Arthaud": "Q439490", "François Asselineau": "Q12972", "Gabriel Attal": "Q30339350", "Delphine Batho": "Q291385",
    "Olivier Becht": "Q30348845", "Xavier Bertrand": "Q203793", "Juan Branco": "Q21890311", "Nicolas Dupont-Aignan": "Q12961",
    "Clara Egger": "Q108584624", "Raphaël Glucksmann": "Q556149", "Anasse Kazib": "Q106405647", "Francis Lalanne": "Q3081533",
    "Marine Le Pen": "Q12927", "David Lisnard": "Q3018298", "Jean-Luc Mélenchon": "Q5829", "Édouard Philippe": "Q3579995",
    "Florian Philippot": "Q3074223", "Natacha Polony": "Q941949", "Bruno Retailleau": "Q2926942", "Teddy Riner": "Q353514",
    "Fabien Roussel": "Q30388733", "Dominique de Villepin": "Q131660", "Éric Zemmour": "Q288477"}
PARTIES = {"La France insoumise": "LFI logo 2026.svg", "Les Écologistes": "Logo Les Écologistes (France).png", "MoDem": "MoDem logo 2019.svg",
    "Renaissance": "Renaissance-logotype-officiel.svg", "Horizons": "Logo Parti Politique Horizons - 2021.svg",
    "Les Républicains": "Les Républicains - logo (France, 2023).svg", "Union des droites pour la République": "UDR logo.png",
    "Rassemblement national": "Logo Rassemblement National.svg", "Parti communiste français": "Logo – Parti communiste français (2018).svg",
    "Debout la France": "Debout la France logo (2017).svg", "Place publique": "Logo Place publique.svg", "Lutte ouvrière": "Logo Lutte Ouvrière.svg",
    "Reconquête": "Logo du parti Reconquête.svg", "Union populaire républicaine": "Logo Union Populaire Républicaine.svg"}
# groups named after one party. GDR and LIOT join several parties, NI is no group, SOC has no free logo.
GROUPS = {"LFI-NFP": "La France insoumise", "ECOS": "Les Écologistes", "DEM": "MoDem", "EPR": "Renaissance", "HOR": "Horizons",
    "DR": "Les Républicains", "UDR": "Union des droites pour la République", "RN": "Rassemblement national"}

# Looked at by hand on 30 Dec 2026, every photo with several similar faces:
# the portrait does not show clearly which person it is, or is no portrait at all (the chamber during a tribute)
NO_PHOTO = {"PA719272", "PA840119", "PA840159", "PA795278"}
# the largest face is a neighbour: where the right face is (share of width, share of height)
PICK = {'PA267763': (0.617, 0.26), 'PA569': (0.517, 0.312), 'PA610654': (0.438, 0.286), 'PA793342': (0.489, 0.454), 'PA794262': (0.495, 0.319), 'PA794750': (0.543, 0.264), 'PA796106': (0.467, 0.152), 'PA841351': (0.566, 0.248), 'PA841613': (0.413, 0.413), 'PA841927': (0.479, 0.294), 'PA842155': (0.546, 0.315), 'PA842183': (0.531, 0.468), 'PA842187': (0.463, 0.457)}


def fetch(url: str) -> bytes:
    for attempt in range(6):
        time.sleep(0.5)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as answer:
                return answer.read()
        except urllib.error.HTTPError as error:
            if error.code not in (429, 503) or attempt == 5:
                raise
            wait = int(error.headers.get("Retry-After") or 15) + 1
            print("asked to wait", wait, "s", flush=True)
            time.sleep(wait)
        except (TimeoutError, urllib.error.URLError):
            if attempt == 5:
                raise


def api(host: str, **query) -> dict:
    return json.loads(fetch(f"https://{host}/w/api.php?" + urllib.parse.urlencode({"format": "json", **query})))


def plain(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", text))).strip()


def best(claims: list) -> str | None:
    named = [(claim["rank"] == "preferred", claim["mainsnak"]["datavalue"]["value"]) for claim in claims if "datavalue" in claim["mainsnak"]]
    return max(named, key=lambda pair: pair[0])[1] if named else None


def main() -> None:
    IMG.mkdir(parents=True, exist_ok=True)
    index, discourse = (json.loads((HERE / "site/data" / name).read_text()) for name in ("index.json", "discourse.json"))
    people = {row[0] for row in index["deputies"]} | {row[0] for row in discourse["people"]}
    query = "SELECT ?id ?img WHERE { ?p wdt:P4123 ?id ; wdt:P18 ?img }"
    found = json.loads(fetch("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(query)))["results"]["bindings"]
    wanted = {}
    for row in sorted(found, key=lambda row: (row["id"]["value"], row["img"]["value"])):
        if "PA" + row["id"]["value"] in people - NO_PHOTO:
            wanted.setdefault(("people", "PA" + row["id"]["value"]), urllib.parse.unquote(row["img"]["value"].split("FilePath/")[1]))
    entities = api("www.wikidata.org", action="wbgetentities", props="claims", ids="|".join(CANDIDATES.values()))["entities"]
    for name, item in CANDIDATES.items():
        if file := best(entities[item]["claims"].get("P18", [])):
            wanted["candidates", name] = file
    wanted |= {("parties", name): file for name, file in PARTIES.items()}

    files, about = sorted(set(wanted.values())), {}
    for start in range(0, len(files), 50):
        pages = api("commons.wikimedia.org", action="query", prop="imageinfo", iiprop="extmetadata|url", iiurlwidth=WIDTH,
                    iiextmetadatafilter="LicenseShortName|LicenseUrl|Artist|Attribution", titles="|".join("File:" + f for f in files[start:start + 50]))["query"]["pages"]
        about |= {page["title"][5:]: page["imageinfo"][0] for page in pages.values() if "imageinfo" in page}

    who, credits, left_out = {"people": {}, "candidates": {}, "parties": {}}, [], []
    for count, ((kind, key), file) in enumerate(sorted(wanted.items())):
        info = about.get(file.replace("_", " "))
        meta = {k: plain(v["value"]) for k, v in info["extmetadata"].items()} if info else {}
        licence = meta.get("LicenseShortName", "")
        if not FREE.match(licence):
            left_out.append((key, file, licence or "not on Commons")); continue
        slug = key if kind == "people" else kind[0] + "-" + re.sub(r"\W+", "-", key.lower())
        url = info["thumburl"]
        target = IMG / (slug + (".png" if url.split("?")[0].lower().endswith("png") else ".jpg"))
        if not target.exists():
            data = fetch(url)
            if data[:3] != b"\xff\xd8\xff" and data[:8] != b"\x89PNG\r\n\x1a\n":
                left_out.append((key, file, "not a jpg or png")); continue
            target.write_bytes(data)
        who[kind][key] = target.name
        credits.append([kind, key, target.name, (meta.get("Attribution") or meta.get("Artist") or "?")[:160], licence, meta.get("LicenseUrl", ""), info["descriptionurl"]])
        if count % 50 == 0:
            print(count, "of", len(wanted), flush=True)
    who["groups"] = {code: who["parties"][party] for code, party in GROUPS.items() if party in who["parties"]}
    (HERE / "web/images.json").write_text(json.dumps(who, ensure_ascii=False, separators=(",", ":")))
    (HERE / "web/credits.json").write_text(json.dumps(credits, ensure_ascii=False, separators=(",", ":")))
    print("saved", len(credits), "of", len(wanted), "| people without a photo:", len(people - who["people"].keys()), "| left out:", left_out)


def faces() -> dict:
    """file -> (width, height, [(x, y, width, height) in pixels, largest first])"""
    found = {}
    for line in subprocess.run(["swift", str(HERE / "find_faces.swift"), str(IMG)], capture_output=True, text=True, check=True).stdout.splitlines():
        name, wide, high, boxes = line.split("\t")
        wide, high = int(wide), int(high)
        found[name] = wide, high, [(x * wide, y * high, w * wide, h * high) for x, y, w, h in (map(float, box.split(",")) for box in boxes.split())]
    return found


def right_face(name: str, wide: int, high: int, boxes: list) -> tuple | None:
    if spot := PICK.get(name.split(".")[0]):
        return min(boxes, key=lambda b: abs((b[0] + b[2] / 2) / wide - spot[0]) + abs((b[1] + b[3] / 2) / high - spot[1]), default=None)
    return boxes[0] if boxes else None


def frame() -> None:
    """The files stay as they are; the page only shows a square of each around the face."""
    who, credits = json.loads((HERE / "web/images.json").read_text()), json.loads((HERE / "web/credits.json").read_text())
    title = {row[2]: urllib.parse.unquote(row[6].split("/wiki/")[1]) for row in credits}
    wide_shots = [name for name, (w, h, boxes) in faces().items() if name in title and w <= WIDTH and (face := right_face(name, w, h, boxes)) and face[2] < 45]
    print("faces under 45 px, fetched at 500 px:", len(wide_shots), flush=True)
    for start in range(0, len(wide_shots), 50):
        part = wide_shots[start:start + 50]
        answer = api("commons.wikimedia.org", action="query", prop="imageinfo", iiprop="url", iiurlwidth=500, titles="|".join(title[name] for name in part))["query"]
        urls = {page["title"]: page["imageinfo"][0]["thumburl"] for page in answer["pages"].values() if "imageinfo" in page}
        for name in part:
            (IMG / name).write_bytes(fetch(urls[title[name].replace("_", " ")]))
    who["frames"], unsure = {}, []
    for name, (w, h, boxes) in faces().items():
        face = right_face(name, w, h, boxes)
        if name not in title or not face:
            unsure.append(name); continue
        side = min(face[2] * 2.2, w, h)
        left = min(max(face[0] + face[2] / 2 - side / 2, 0), w - side)
        top = min(max(face[1] + face[3] / 2 - side * 0.48, 0), h - side)
        who["frames"][name] = [round(100 * value / side, 1) for value in (w, left, top)]
    (HERE / "web/images.json").write_text(json.dumps(who, ensure_ascii=False, separators=(",", ":")))
    print("framed", len(who["frames"]), "| not framed:", unsure)


if __name__ == "__main__":
    frame() if "frame" in sys.argv else main()
