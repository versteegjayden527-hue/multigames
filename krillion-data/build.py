"""Build the Classic pack from independently downloaded source snapshots."""
import argparse
import csv
import hashlib
import io
import json
import re
import string
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("sources", type=Path)
args = parser.parse_args()
sources = args.sources

def zipped(archive, member):
    with zipfile.ZipFile(sources / archive) as bundle:
        with bundle.open(member) as file:
            yield from io.TextIOWrapper(file, encoding="utf-8")

def key(s):
    s = unicodedata.normalize("NFC", s.lower())
    return re.sub(r"\s+", " ", s.strip()).translate(str.maketrans("’‘‐‑–—", "''----"))

def letters(s):
    return "".join(c for c in unicodedata.normalize("NFD", key(s)) if c.isalpha())

def usable(s):
    return 1 <= len(s) <= 150 and any(c.isalpha() for c in s)

def row(label, rank=0, nl=None, aliases=()):
    return label, rank, nl or label, aliases

candidates = defaultdict(lambda: defaultdict(list))
seen = set()

def add(theme, family, source, en, nl, rows, word=False, max_size=8500):
    canonical = {}
    for item in sorted(rows, key=lambda a: (-a[1], key(a[0]))):
        label = item[0]
        if usable(label):
            canonical.setdefault(key(label), item)
    if not 500 <= len(canonical) <= max_size:
        return
    signature = hashlib.sha256("\0".join(sorted(canonical)).encode()).digest()
    if signature in seen:
        return
    seen.add(signature)
    candidates[theme][family].append((source, en, nl, canonical, word))

def letters_questions(theme, family, source, nouns, rows, limits, language=None):
    """Provide concrete, independently checked letter and length constraints."""
    en, nl = nouns
    parts = [(item, letters(item[0])) for item in rows]
    def emit(suffix, achter, condition):
        selected = []
        for item, name in parts:
            if not condition(name):
                continue
            label, rank, translation, aliases = item
            if theme == "places":
                translation = translation if condition(letters(translation)) else label
                aliases = tuple(alias for alias in aliases if condition(letters(alias)))
            selected.append(row(label, rank, translation, aliases))
        add(theme, family, source, f"Name {en} {suffix}.",
            f"Noem {nl} {achter}.", selected, word=language is not None)
    if "initial" in limits:
        for char in string.ascii_lowercase:
            emit(f"whose name begins with {char.upper()}" if not language else f"that begins with {char.upper()}",
                 f"waarvan de naam met een {char.upper()} begint" if not language else f"dat met een {char.upper()} begint",
                 lambda word: word.startswith(char))
    if "end" in limits:
        for char in string.ascii_lowercase:
            emit(f"whose name ends in {char.upper()}" if not language else f"that ends in {char.upper()}",
                 f"waarvan de naam eindigt op een {char.upper()}" if not language else f"dat eindigt op een {char.upper()}",
                 lambda word: word.endswith(char))
    if "length" in limits:
        for length in range(3, 21):
            emit(f"with exactly {length} letters" if language else f"whose name has exactly {length} letters",
                 f"van precies {length} letters" if language else f"waarvan de naam precies {length} letters telt",
                 lambda word: len(word) == length)
    if "contains" in limits:
        for pair in ("a", "e", "i", "o", "u", "y", "st", "ch", "th", "sh", "ar", "er",
                     "an", "ou", "oo", "ee", "ie", "in", "en", "ge", "ll", "sch", "ij",
                     "aa", "oe", "ui", "ei", "au", "ng", "or", "al", "ph", "ck", "tt",
                     "str", "nd", "br", "rd", "mp", "sp", "es", "le", "de", "re", "te"):
            emit(f"whose name contains {pair.upper()}" if not language else f"containing {pair.upper()}",
                 f"waarvan de naam {pair.upper()} bevat" if not language else f"met {pair.upper()} erin",
                 lambda word: pair in word)
    if "double" in limits:
        emit("with two identical consecutive letters", "met twee dezelfde letters direct na elkaar",
             lambda word: re.search(r"(.)\1", word))

def geography():
    countries, continents = {}, defaultdict(set)
    for line in (sources / "countryInfo.txt").read_text().splitlines():
        if line.startswith("#") or not line:
            continue
        p = line.split("\t")
        countries[p[0]] = p[4]
        continents[p[8]].add(p[0])

    # The country names come from Unicode CLDR, via Node's Intl.DisplayNames.
    import subprocess
    nl_names = json.loads(subprocess.check_output([
        "node", "-e", "const d=new Intl.DisplayNames(['nl'], {type:'region'});"
        " console.log(JSON.stringify(Object.fromEntries(process.argv.slice(1).map(x=>[x,d.of(x)]))))",
        *countries], text=True))
    places, localized = [], defaultdict(lambda: defaultdict(list))
    for line in zipped("cities.zip", "cities500.txt"):
        p = line.rstrip("\n").split("\t")
        if p[6] != "P" or p[7] in ("PPLX", "PPLQ", "PPLW", "PPLH", "PPLCH"):
            continue
        places.append((p[0], p[1], p[2], p[8], int(p[14]), float(p[4]), float(p[5])))
    ids = {p[0] for p in places}
    for line in zipped("alternates.zip", "alternateNamesV2.txt"):
        p = line.rstrip("\n").split("\t")
        if p[2] not in ("nl", "en") or p[1] not in ids or any(p[6:10]):
            continue
        if usable(p[3]):
            localized[p[1]][p[2]].append((p[4] != "1", p[5] == "1", p[3]))
    all_places, by_country = [], defaultdict(list)
    for code, name, plain, country, population, lat, lon in places:
        en = sorted(localized[code]["en"])
        nl = sorted(localized[code]["nl"])
        translated = nl[0][2] if nl else name
        item = row(name, population, translated, [plain, *(a[2] for a in en), *(a[2] for a in nl)])
        all_places.append((item, country, population, lat, lon))
        by_country[country].append(item)

    for code, en in countries.items():
        nl = nl_names[code]
        en = "Netherlands" if code == "NL" else en
        en_in = "the " + en if en in {"Netherlands", "United States", "United Kingdom",
                                     "Philippines", "United Arab Emirates", "Czech Republic"} else en
        article = {"US": "de ", "GB": "het ", "PH": "de ", "AE": "de ", "MV": "de ",
                   "BS": "de ", "KM": "de ", "SC": "de ", "NL": ""}
        nl_in = article.get(code, "") + nl
        add("places", "countries", "geonames", f"Name a city or town in {en_in}.",
            f"Noem een stad of dorp in {nl_in}.", by_country[code], max_size=24000)
    regions = {"AF": ("Africa", "Afrika"), "AS": ("Asia", "Azië"),
               "EU": ("Europe", "Europa"), "NA": ("North America", "Noord-Amerika"),
               "SA": ("South America", "Zuid-Amerika"), "OC": ("Oceania", "Oceanië")}
    for code, (en, nl) in regions.items():
        places_in_region = [item for item, c, pop, *_ in all_places if c in continents[code] and pop >= 10000]
        add("places", "continents", "geonames", f"Name a city in {en} with at least 10,000 residents.",
            f"Noem een stad in {nl} met minstens 10.000 inwoners.", places_in_region)
        letters_questions("places", "continent names", "geonames",
            (f"a city or town in {en} with at least 1,000 residents",
             f"een stad of dorp in {nl} met minstens 1.000 inwoners"),
            [item for item, c, pop, *_ in all_places if c in continents[code] and pop >= 1000],
            ("initial", "length"))
    for low, high in [(100000, 249999), (250000, 499999), (500000, 999999)]:
        add("places", "population", "geonames",
            f"Name a city or town with {low:,} to {high:,} residents.",
            f"Noem een stad of dorp met {low:,} tot {high:,} inwoners.".replace(",", "."),
            (item for item, _, pop, *_ in all_places if low <= pop <= high), max_size=22000)
    large = [item for item, _, pop, *_ in all_places if pop >= 10000]
    for en, nl, pred in {
        "N": ("north of the equator", "ten noorden van de evenaar", lambda lat, lon: lat > 0),
        "S": ("south of the equator", "ten zuiden van de evenaar", lambda lat, lon: lat < 0),
        "W": ("west of Greenwich", "ten westen van Greenwich", lambda lat, lon: lon < 0),
        "E": ("east of Greenwich", "ten oosten van Greenwich", lambda lat, lon: lon > 0),
    }.values():
        add("places", "world", "geonames",
            f"Name a city {en} with at least 25,000 residents.",
            f"Noem een stad {nl} met minstens 25.000 inwoners.",
            (item for item, _, pop, lat, lon in all_places if pop >= 25000 and pred(lat, lon)), max_size=21000)
    letters_questions("places", "global names", "geonames",
        ("a city of at least 10,000 residents", "een stad met minstens 10.000 inwoners"),
        large, ("initial", "end", "length", "contains", "double"))

def names():
    tally = defaultdict(Counter)
    with zipfile.ZipFile(sources / "names.zip") as bundle:
        for year in range(1880, 2026):
            with bundle.open(f"yob{year}.txt") as file:
                for name, sex, count in csv.reader(io.TextIOWrapper(file, encoding="utf-8")):
                    tally[sex][name] += int(count)
    count_all = tally["F"] + tally["M"]
    for nameset, en, nl in ((count_all, "a first name", "een voornaam"),
            (tally["F"], "a girl's first name", "een meisjesnaam"),
            (tally["M"], "a boy's first name", "een jongensnaam")):
        rows = [row(name, count) for name, count in nameset.items()]
        letters_questions("names", en, "ssa", (en, nl), rows, ("initial", "end", "length", "contains", "double"))
        add("names", "base", "ssa", f"Name {en} recorded at least 1,000 times in the U.S.",
            f"Noem {nl} die in de VS minstens 1.000 keer is geregistreerd.",
            (row(n, c) for n, c in nameset.items() if c >= 1000))

def birds():
    rows = []
    with (sources / "birds.csv").open(newline="", encoding="utf-8") as file:
        for bird in csv.DictReader(file):
            if bird["taxon_group"] != "Aves" or bird["record_type"] != "species":
                continue
            en = bird["common_name_en"] or bird["common_name"]
            nl = bird["common_name_nl"]
            if en and nl:
                rank = float(bird["commonness"] or 0)
                rows.append(row(en, rank, nl, (bird["scientific_name"], bird["common_name"])))
    add("birds", "species", "birdnet", "Name a bird species.", "Noem een vogelsoort.", rows, max_size=15000)
    letters_questions("birds", "English name", "birdnet",
        ("a bird species (English common name)", "een vogelsoort (Engelse soortnaam)"),
        [row(item[0], item[1]) for item in rows], ("initial", "end", "length", "contains"))
    letters_questions("birds", "Dutch name", "birdnet",
        ("a bird species (Dutch common name)", "een vogelsoort (Nederlandse soortnaam)"),
        [row(item[2], item[1]) for item in rows], ("initial", "end", "length", "contains"))
    # These are explicit common-name questions. They make no claim about taxonomy by name.
    for token, nl in [("warbler", "warbler"), ("sparrow", "sparrow"), ("finch", "finch"),
                      ("green", "green"), ("white", "white"), ("black", "black"),
                      ("red", "red"), ("brown", "brown"), ("blue", "blue"),
                      ("gray", "gray"), ("yellow", "yellow")]:
        add("birds", "name words", "birdnet",
            f"Name a bird species with {token} in its English name.",
            f"Noem een vogelsoort met {nl} in de Engelse naam.",
            (item for item in rows if re.search(rf"\b{token}\b", item[0].lower())))

def wordnet():
    translations, tagged, tagged_sense = defaultdict(list), Counter(), Counter()
    for line in (sources / "odwn.tab").open(encoding="utf-8"):
        if line.startswith("#"):
            continue
        synset, kind, value = line.rstrip("\n").split("\t", 2)
        if kind == "nld:lemma" and usable(value):
            translations[synset].append(value)
    for line in zipped("wordnet.zip", "wordnet/index.sense"):
        sense, offset, _, count = line.split()
        lemma = sense.split("%", 1)[0].replace("_", " ")
        tagged[lemma] += int(count)
        tagged_sense[(lemma, offset)] += int(count)

    graph, children = {}, defaultdict(list)
    parts = {}
    for pos in ("noun", "verb", "adj", "adv"):
        vocab = {}
        for line in zipped("wordnet.zip", f"wordnet/data.{pos}"):
            if not line[0].isdigit():
                continue
            p = line.split("|", 1)[0].split()
            sid = p[0] + "-" + p[2]
            count = int(p[3], 16)
            words = [word.replace("_", " ") for word in p[4:4 + 2 * count:2]]
            for term in words:
                if len(term) >= 3 and term.isalpha() and term.islower():
                    vocab[term] = row(term, tagged[term])
            if pos != "noun":
                continue
            graph[sid] = words
            start = 5 + count * 2
            for i in range(start, start + int(p[start - 1]) * 4, 4):
                symbol, target, target_pos, _ = p[i:i+4]
                if symbol == "@":
                    children[target + "-" + target_pos].append(sid)
        parts[pos] = vocab

    roots = [
        ("animal", "an animal", "een dier"), ("mammal", "a mammal", "een zoogdier"),
        ("fish", "a fish", "een vissoort"), ("insect", "an insect", "een insect"),
        ("plant", "a plant", "een plant"), ("tree", "a tree", "een boom"),
        ("flower", "a type of flower", "een bloemsoort"),
        ("food", "a type of food or drink", "een soort eten of drinken"),
        ("person", "a type of person or profession", "een soort persoon of een beroep"),
        ("vehicle", "a vehicle", "een voertuig"), ("furniture", "a piece of furniture", "een meubelstuk"),
        ("tool", "a tool", "een stuk gereedschap"), ("garment", "a garment", "een kledingstuk"),
        ("instrumentality", "a man-made tool, device or piece of equipment", "een door mensen gemaakt hulpmiddel of apparaat"),
        ("building", "a type of building", "een soort gebouw"),
        ("game", "a game", "een spel"),
        ("body_part", "a part of the body", "een lichaamsdeel"),
        ("artifact", "a man-made object", "een voorwerp dat door mensen is gemaakt"),
        ("clothing", "a type of clothing", "een soort kleding"),
        ("fungus", "a kind of fungus", "een schimmel- of paddenstoelensoort"),
        ("substance", "a substance or material", "een stof of materiaal"),
    ]
    index = {}
    for line in zipped("wordnet.zip", "wordnet/index.noun"):
        if not line[0].isspace():
            p = line.split()
            index[p[0]] = [val + "-n" for val in p[6 + int(p[3]):]]
    for root, en, nl in roots:
        seed = {
            "fish": "02512053-n", "game": "00455599-n", "food": "00021265-n",
            "plant": "00017222-n", "tree": "13104059-n", "tool": "04451818-n",
            "building": "02913152-n", "flower": "11669921-n", "vehicle": "04524313-n",
            "garment": "03419014-n", "animal": "00015388-n", "mammal": "01861778-n",
            "insect": "02159955-n", "body_part": "05220461-n", "person": "00007846-n",
        }.get(root, index[root][0])
        pending = [seed]
        visited = set()
        while pending:
            sid = pending.pop()
            if sid in visited:
                continue
            visited.add(sid)
            pending.extend(children[sid])
        rows = []
        for sid in sorted(visited - {seed}):
            terms = [t for t in graph.get(sid, []) if usable(t) and t[0].islower()]
            if not terms:
                continue
            # Prefer names whose most frequent noun sense is within this category.
            # Other labels can denote the same concept in WordNet but confuse players.
            direct = [t for t in terms if index.get(t.replace(" ", "_"), [sid])[0] in visited]
            if not direct:
                direct = [t for t in terms if " " in t]
            if not direct:
                continue
            direct.sort(key=lambda t: -tagged_sense[(t, sid[:8])])
            dutch = sorted(set(translations.get(sid, [])), key=lambda t: (len(t), t))
            rows.append(row(direct[0], max(tagged_sense[(t, sid[:8])] for t in direct),
                            dutch[0] if dutch else None, (*direct[1:], *dutch)))
        add("meaning", "topic", "wordnet+odwn", f"Name {en}.", f"Noem {nl}.", rows, max_size=23000)
        if root in ("animal", "plant", "food", "body_part", "mammal", "tree", "fish", "insect", "artifact", "substance"):
            # English spelling is part of the answer in these variants.
            letters_questions("meaning", root, "wordnet",
                (en + " (English name)", nl + " (Engelse naam)"),
                [row(item[0], item[1]) for item in rows], ("initial", "contains", "length"))

    en_words = {}
    for words in parts.values():
        en_words.update(words)
    dutch_words = [row(w, -len(w)) for w in (sources / "dutch-checked.txt").read_text().splitlines()
                   if len(w) >= 3 and w.isalpha() and w.islower()]
    for lang, source, nouns, words in [
        ("en", "wordnet", ("an English word", "een Engels woord"), list(en_words.values())),
        ("nl", "opentaal", ("a Dutch word", "een Nederlands woord"), dutch_words)
    ]:
        letters_questions("spelling", lang, source, nouns, words,
                          ("initial", "end", "length", "contains", "double"), language=lang)
    for pos, en, nl in [("noun", "an English noun", "een Engels zelfstandig naamwoord"),
                       ("verb", "an English verb", "een Engels werkwoord"),
                       ("adj", "an English adjective", "een Engels bijvoeglijk naamwoord"),
                       ("adv", "an English adverb", "een Engels bijwoord")]:
        letters_questions("spelling", pos, "wordnet", (en, nl), list(parts[pos].values()),
                          ("initial", "end", "length", "contains", "double"), language="en")

def build_question(theme, family, candidate):
    source, en, nl, canonical, word = candidate
    ordered = list(canonical.values())
    answers, labels, claims = {}, {}, defaultdict(set)
    for i, (label, _, translated, synonyms) in enumerate(ordered):
        if i == len(ordered) - 1:
            score = 100
        else:
            fraction = i / len(ordered)
            score = 10 if fraction < .22 else 30 if fraction < .55 else 60 if fraction < .85 else 85
        answers[label] = score
        if translated != label:
            labels[label] = translated
        for alias in (translated, *synonyms):
            if usable(alias):
                claims[key(alias)].add(label)
    aliases = {}
    for alias, owners in sorted(claims.items()):
        if len(owners) == 1 and alias not in canonical:
            aliases[alias] = next(iter(owners))
    question = {"q": en, "nl": nl, "cat": "Classic", "theme": theme, "source": source, "a": answers}
    if word:
        question["word"] = True
    labels = {answer: label for answer, label in labels.items()
              if key(label) == key(answer) or aliases.get(key(label)) == answer}
    if labels:
        question["labels"] = labels
    if aliases:
        question["aliases"] = aliases
    return question

geography()
names()
birds()
wordnet()

quotas = {"places": 130, "names": 65, "birds": 55, "meaning": 52, "spelling": 198}
selected = []
for theme, target in quotas.items():
    families = candidates[theme]
    print(theme, target, {family: len(rows) for family, rows in families.items()})
    # Prefer broad questions before letter variants. Spread the rest across different families.
    priority = {"places": ("countries", "continents", "world"),
                "names": ("base",), "birds": ("species", "name words"),
                "meaning": ("topic",)}.get(theme, ())
    choices = [(family, candidate) for family in priority for candidate in families.pop(family, [])]
    for family, pool in families.items():
        pool.sort(key=lambda c: hashlib.sha256(c[1].encode()).digest())
    while len(choices) < target and any(families.values()):
        for family, pool in families.items():
            if pool:
                choices.append((family, pool.pop()))
    selected.extend((theme, family, candidate) for family, candidate in choices[:target])

if len(selected) != 500:
    raise SystemExit(f"Only {len(selected)} eligible questions, expected 500")
pack = [build_question(*entry) for entry in selected]
pack_path = ROOT / "krillion-packs.json"
packs = json.loads(pack_path.read_text())
packs["Classic"] = pack
def dump(p,obj): p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
def split(root,packs):
    parts = []
    for offset in range(0, len(packs['Classic']), 50):
        target = 'krillion-data/classic-%02d.json' % (offset // 50 + 1)
        dump(root / target, packs['Classic'][offset:offset+50])
        parts.append(target)
    dump(root / 'krillion-packs.json', {**packs, 'Classic': parts})
split(ROOT, packs)
print("Questions:", len(pack), "Answers:", sum(len(q["a"]) for q in pack),
      "Minimum:", min(len(q["a"]) for q in pack))
