"""Build data/hoce.json (and docs/data.json for the app) and check every quote and caption against the source PDF (needs pdftotext)."""
import json, os, re, subprocess, pathlib
# Folder with the three publisher PDFs (not part of the repository).
SRC = pathlib.Path(os.environ.get("PDF_DIR", "papers"))

def q(part, where, quote):
    return {"part": part, "where": where, "quote": quote}

STUDIES = [
 {"id": "michelan", "pdf": "michelan.pdf", "doi": "10.1371/journal.pone.0060004", "license": "CC BY", "expert_label": "Supported",
  "our_reading": "Supports, partly: richness effect on sprout length and root biomass, not on aboveground biomass",
  "quotes": [
   q("H", "Introduction", "We tested the hypothesis that the invasibility of freshwater environments by U. arrecta is negatively related to the richness and abundance of native species."),
   q("O", "Methods, Experiment 1", "four different levels of richness were generated, corresponding to 0, 1, 3 or 5 species."),
   q("O", "Methods, Experiment 1", "As a measure of U. arrecta growth, we quantified the following traits: sprout length and aboveground and root dry weight biomass."),
   q("C", "Methods", "two experiments were conducted in a greenhouse"),
   q("E", "Results, Experiment 1", "only the native aboveground biomass had a significant and negative effect"),
   q("E", "Discussion", "the density of any of the native species was a more important factor in explaining the U. arrecta invasion success than was native richness."),
   q("E", "Discussion", "our results did not support the view that native species are able to preclude the invasion process"),
   q("C", "Methods, Experiment 1", "we used trays (0.70×0.45×0.30 m"),
  ]},
 {"id": "fernandes", "pdf": "fernandes.pdf", "doi": "10.1590/s2179-975x2013000200011", "license": "CC BY-NC", "expert_label": "Undecided",
  "our_reading": "Neutral: the design cannot separate resistance from invader impact",
  "quotes": [
   q("H", "Introduction", "hypothesized that its establishment is negatively associated with the success of native aquatic macrophytes."),
   q("O", "Methods", "We found eight streams which shared both types of patches close to each other"),
   q("C", "Methods", "We visited 20 streams in the northwest region of Paraná State"),
   q("E", "Results", "Native taxa richness varied between 3 and 5 taxa in patches without dominance of U. arrecta"),
   q("E", "Discussion", "It is difficult to conclude about causes when an observational"),
   q("E", "Conclusion", "although biotic resistance by native communities could also be an explanation."),
   q("C", "Methods", "We recorded the species and their relative abundance within a 1 × 1 m square"),
  ]},
 {"id": "leprieur", "pdf": "leprieur.pdf", "doi": "10.1371/journal.pbio.0060028", "license": "CC BY", "expert_label": "Questioned",
  "our_reading": "Does not support: predicted negative relationship not found (rs = -0.034, p = 0.400)",
  "quotes": [
   q("H", "Abstract", "predicting that species-rich communities will readily impede the establishment of non-native species"),
   q("O", "Introduction", "the number of non-native fish established per river basin"),
   q("O", "Materials and Methods", "we analysed the form and the significance of the relationship between the number of native species and the residuals from a GLM"),
   q("C", "Materials and Methods", "We applied hierarchical partitioning to a subsample of 597 basins"),
   q("E", "Discussion", "cannot explain the pattern of fish invasions observed, because no negative relationship between native and non-native species richness was found"),
  ]},
]

VIEW = {
 "michelan": {"short":"Michelan et al. 2013","place":"Greenhouse, Maringá, Brazil",
  "title":"Native Macrophyte Density and Richness Affect the Invasiveness of a Tropical Poaceae Species",
  "pdf_url":"https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0060004&type=printable",
  "H":"More species and more native plants make the invasive grass grow less.",
  "O":"Trays with 0, 1, 3 or 5 native species (total 15 plants), then a separate density experiment. Invasion success is the growth of added grass fragments: sprout length, aboveground and root dry mass.",
  "C":"Aquatic macrophytes in trays. Natives grown 120 days, invader observed 75 days.",
  "E":"Richness lowers sprout length (p = 0.015) and root mass (p = 0.026), not aboveground mass (p = 0.657). The authors infer that density matters more than richness.",
  "from":"Native richness and density","to":"Invader growth","link":"lowers","tone":"support",
  "why":"Two of three growth measures respond to richness. The richness analysis includes trays without any native plant, so part of the effect may come from plants being present at all (our caveat, not tested in the paper)."},
 "fernandes": {"short":"Fernandes et al. 2013","place":"Eight streams, Paraná, Brazil",
  "title":"Diversity and biomass of native macrophytes are negatively related to dominance of an invasive Poaceae in Brazilian sub-tropical streams",
  "pdf_url":"https://www.scielo.br/j/alb/a/cpnCKgfRLnH64yQn6MVHvGm/?lang=en&format=pdf",
  "H":"Where the invasive grass is established, native macrophytes do worse.",
  "O":"Paired patches, dominated and not dominated by the grass. Native richness, Shannon diversity and dry mass compared with paired t-tests.",
  "C":"20 streams visited, the 8 with both patch types analysed. Field survey at one point in time.",
  "E":"Richness is higher where the grass is not dominant (t = -7.87, df = 7, p < 0.001). The authors cannot tell resistance from impact.",
  "from":"Invader dominance","to":"Native richness and biomass","link":"goes with lower","tone":"neutral",
  "why":"The pattern fits resistance and also fits the invader displacing natives. The design cannot separate the two, and the authors say so."},
 "leprieur": {"short":"Leprieur et al. 2008","place":"River basins worldwide",
  "title":"Fish Invasions in the World's River Systems: When Natural Processes Are Blurred by Human Activities",
  "pdf_url":"https://journals.plos.org/plosbiology/article/file?id=10.1371/journal.pbio.0060028&type=printable",
  "H":"Prediction tested: basins rich in native fish hold fewer non-native fish species.",
  "O":"Number of established non-native species per basin. Native richness is correlated with the residuals of a model that accounts for environment and human activity.",
  "C":"1,055 basins mapped, 597 with all variables used in the statistics.",
  "E":"No negative relationship (rs = -0.034, p = 0.400). Native richness has 5.16% independent effect, GDP 43.06%.",
  "from":"Native fish richness","to":"Number of non-native species","link":"no relationship with","tone":"against",
  "why":"The predicted negative relationship is absent. This is a null result, not evidence that richness helps invaders."},
}
DIFFERENCES = [
 {"aspect":"What counts as diversity","kind":"Measurement","cells":["Richness set by the experimenter; native biomass and density","Observed richness, Shannon index, native biomass","Number of native fish species in a basin"]},
 {"aspect":"What counts as invasion success","kind":"Measurement","cells":["Growth of newly added fragments","Whether the grass dominates a patch","Number of non-native species that established"]},
 {"aspect":"Spatial scale","kind":"Context","cells":["Tray, under 1 m²","1 m² squares in stream patches","Whole river basin"]},
 {"aspect":"Direction of the question","kind":"Meaning","cells":["Do natives limit the invader?","Do natives do worse where the invader dominates?","Do richer communities collect fewer invaders?"]},
 {"aspect":"Main rival explanation","kind":"Meaning","cells":["One strong competitor (sampling effect)","The invader displaces the natives","Human activity drives introductions"]},
]
for st in STUDIES:
    st.update(VIEW[st["id"]])

# How each evidence passage bears on the hypothesis (our reading; the authors' own wording is in the quote).
TONE = {
 "only the native aboveground biomass": "support",
 "the density of any of the native species": "neutral",
 "our results did not support the view": "against",
 "Native taxa richness varied": "neutral",
 "It is difficult to conclude about causes": "neutral",
 "although biotic resistance by native": "neutral",
 "cannot explain the pattern of fish invasions": "against",
}
# Which HOCE part each difference belongs to, and why it counts as measurement, context or meaning.
DIFF_META = [
 ("O", "The studies count diversity in different units. This changes the number, not the question."),
 ("O", "Invasion success is a growth rate, a yes/no dominance, and a species count. All three stand in for 'the invader did well'."),
 ("C", "Tray, stream patch and river basin are different conditions. Results at one scale need not hold at another."),
 ("H", "One study asks whether natives limit the invader, one asks the reverse, one asks about correlation. The shared name hides three questions."),
 ("E", "Each study names a different alternative explanation, so the same pattern would mean different things."),
]
for d, (part, note) in zip(DIFFERENCES, DIFF_META):
    d["part"], d["note"] = part, note
for st in STUDIES:
    for x in st["quotes"]:
        if x["part"] == "E":
            x["tone"] = next(v for k, v in TONE.items() if x["quote"].startswith(k))


# Figures and tables that carry the findings. `caption` must occur on the PDF page (checked below); `shows` is our reading.
FIGS = {
 "michelan": [
  {"part": "E", "label": "Table 1", "caption": "Partial regression coefficients (6 standard errors) derived from multiple regression models evaluating the relationship between U. arrecta traits and three explanatory variables",
   "shows": "The richness effect on each growth measure: sprout length P = 0.015, aboveground biomass P = 0.657, root biomass P = 0.026."},
  {"part": "E", "label": "Figure 1", "caption": "Effects of single native species on Urochloa arrecta growth",
   "shows": "Growth of the invader (sprout length, aboveground and root biomass) when it grows with one native species."},
  {"part": "E", "label": "Figure 2", "caption": "Effects of the densities of five native species on the exotic species",
   "shows": "How the density of each native species relates to the invader's sprout length and biomass."},
 ],
 "fernandes": [
  {"part": "C", "label": "Figure 1", "caption": "Paran\u00e1 State map and sampling locations (1 to 8)",
   "shows": "Where the eight streams lie."},
  {"part": "E", "label": "Table 1", "caption": "Taxa recorded in patches dominated and non-dominated by Urochloa arrecta in the surveyed streams",
   "shows": "Which plant taxa grow in patches with and without the invasive grass."},
  {"part": "E", "label": "Figure 3", "caption": "Native species taxa richness (A) and native species biomass (B) in patches dominated and not dominated by U. arrecta",
   "shows": "Richness is higher where the grass does not dominate (t = -7.87, df = 7, p < 0.001; the test is reported in the text on PDF page 4)."},
 ],
 "leprieur": [
  {"part": "C", "label": "Figure 1", "caption": "Worldwide Distribution of Non-Native Freshwater Fish",
   "shows": "Maps of non-native species per river basin, for 1,055 basins."},
  {"part": "E", "label": "Table 1", "caption": "Spearman Rank Correlation (rs) between the Number of Non-Native Fish Species (Residuals) and Each Explanatory Variable",
   "shows": "Native species number against non-native species number (listed under the biotic resistance hypothesis, n = 597): rs = -0.034, p = 0.400."},
  {"part": "E", "label": "Table 2", "caption": "Independent Effect of Each Environmental and Human Activity\u2013Related Variable on the Number of Non-Native Species per Basin",
   "shows": "Independent effect on the number of non-native species per basin: native species 5.16%, gross domestic product 43.06%."},
 ],
}
for st in STUDIES:
    st["figs"] = FIGS[st["id"]]


# Numbers for the two charts. Each entry is checked against the PDF: `text` must occur on a page (normalised),
# or `rx` must match the page layout text. `pdf_page` is the first page that passes.
P = "p"
CHARTS = {
 "scale": [
  {"study": "michelan", "n": 60, "unit": "trays", "what": "Experiment 1", "text": "a total of 60 trays"},
  {"study": "fernandes", "n": 8, "unit": "streams", "what": "Stream survey", "text": "We surveyed eight streams"},
  {"study": "leprieur", "n": 597, "unit": "basins", "what": "Used in the statistics", "text": "Hierarchical partitioning was applied to the 597 basins"},
  {"study": "leprieur", "n": 1055, "unit": "basins", "what": "Mapped", "text": "in 1,055 river basins covering more than 80%", "light": True},
 ],
 "pvalues": [
  {"study": "michelan", "id": "m1", "p": 0.015, "label": "Sprout length", "test": "Multiple regression, native richness", "src": "Table 1", "rx": r"Sprout length[\s\S]*?Native species richness \(1\)\s+\S+\s+\S+\s+\S+\s+0\.015\b"},
  {"study": "michelan", "id": "m2", "p": 0.657, "label": "Aboveground biomass", "test": "Multiple regression, native richness", "src": "Table 1", "rx": r"Aboveground biomass[\s\S]*?Native species richness \(1\)\s+\S+\s+\S+\s+\S+\s+0\.657\b"},
  {"study": "michelan", "id": "m3", "p": 0.026, "label": "Root biomass", "test": "Multiple regression, native richness", "src": "Table 1", "rx": r"Root biomass[\s\S]*?Native species richness \(1\)\s+\S+\s+\S+\s+\S+\s+0\.026\b"},
  {"study": "fernandes", "id": "f1", "p": 0.001, "lt": True, "label": "Richness, dominated vs not", "test": "t-test, 8 streams (t = -7.87, df = 7)", "src": "Results text", "rx": r"t = \S7\.87; DF = 7; p < 0\.001"},
  {"study": "leprieur", "id": "l1", "p": 0.400, "label": "Biotic resistance: native richness", "test": "Spearman correlation, 597 basins (rs = -0.034)", "src": "Table 1", "rx": r"Biotic resistance hypothesis\s+Number of native species\s+\S+\s+0\.400\b"},
  {"study": "leprieur", "id": "l2", "p": 0.062, "label": "Biotic acceptance: native richness", "test": "Spearman correlation, 597 basins (rs = 0.093)", "src": "Table 1", "rx": r"Number of native species\s+0\.093\s+0\.062\b"},
 ],
}


# Which existing passage (q) or figure/table (f) of each study stands behind each difference, in study order.
# Nothing is rewritten: build.py copies the text and page that were already verified above.
DIFF_REFS = [
    [("q", 1), ("f", 2), ("q", 2)],   # what counts as diversity
    [("q", 2), ("q", 1), ("q", 1)],   # what counts as invasion success
    [("q", 7), ("q", 6), ("q", 3)],   # spatial scale
    [("q", 0), ("q", 0), ("q", 0)],   # direction of the question
    [("q", 5), ("q", 5), ("f", 2)],   # main rival explanation
]
# Thought experiment, shown as ours in the app: what the measurement differences would look like on one yardstick.
DIFF_TITLES = {
    "What counts as diversity": "What did each study count as diversity?",
    "What counts as invasion success": "What did each study count as a successful invasion?",
    "Spatial scale": "How large an area did each study look at?",
    "Direction of the question": "Which way does each study ask the question?",
    "Main rival explanation": "What other explanation does each study give?",
}
DIFF_COMMON = {
    "What counts as diversity": "Number of native species present",
    "What counts as invasion success": "How well the invader did, on one shared scale",
}

def norm(s):
    s = s.replace("ﬁ", "fi").replace("ﬂ", "fl").replace("×", "6")  # Michelan's text layer encodes × as 6
    s = re.sub(r"-\s*\n\s*", "", s)
    return re.sub(r"[^0-9a-zà-ÿ]", "", s.lower())

bad = 0
PAGES = {}
RAW = {}
for st in STUDIES:
    pages, n = [], 1
    PAGES[st["id"]] = pages
    RAW[st["id"]] = raw = []
    while True:
        r = subprocess.run(["pdftotext", "-f", str(n), "-l", str(n), str(SRC / st["pdf"]), "-"], capture_output=True, text=True)
        if r.returncode: break
        pages.append(norm(r.stdout))
        raw.append(subprocess.run(["pdftotext", "-layout", "-f", str(n), "-l", str(n), str(SRC / st["pdf"]), "-"], capture_output=True, text=True).stdout)
        n += 1
    for x in st["quotes"]:
        hit = [i + 1 for i, p in enumerate(pages) if norm(x["quote"]) in p]
        x["pdf_page"] = hit[0] if hit else None
        if not hit:
            bad += 1; print("TIDAK COCOK:", st["id"], x["quote"][:70])
        else:
            print(st["id"], x["part"], "hlm", hit[0], "ok")
for st in STUDIES:
    for f in st["figs"]:
        hit = [i + 1 for i, p in enumerate(PAGES[st["id"]]) if norm(f["caption"]) in p]
        f["pdf_page"] = hit[0] if hit else None
        if not hit:
            bad += 1; print("TIDAK COCOK (keterangan):", st["id"], f["label"])
        else:
            print(st["id"], f["label"], "hlm", hit[0], "ok")
def first_page(study, item):
    if "text" in item:
        hit = [i + 1 for i, p in enumerate(PAGES[study]) if norm(item["text"]) in p]
    else:
        hit = [i + 1 for i, p in enumerate(RAW[study]) if re.search(item["rx"], p)]
    return hit[0] if hit else None
for key in CHARTS:
    for it in CHARTS[key]:
        it["pdf_page"] = first_page(it["study"], it)
        if it["pdf_page"] is None:
            bad += 1; print("TIDAK COCOK (grafik):", it["study"], it.get("label") or it["what"])
        else:
            print("grafik", key, it["study"], "hlm", it["pdf_page"], "ok")
        it.pop("rx", None); it.pop("text", None)
for d, refs in zip(DIFFERENCES, DIFF_REFS):
    d["refs"] = []
    for st, (kind, i) in zip(STUDIES, refs):
        x = st["quotes"][i] if kind == "q" else st["figs"][i]
        assert x["pdf_page"], (st["id"], kind, i)
        d["refs"].append({"study": st["id"], "label": x["where"] if kind == "q" else x["label"],
                          "text": x["quote"] if kind == "q" else x["caption"], "pdf_page": x["pdf_page"]})
    d["title"] = DIFF_TITLES[d["aspect"]]
    if d["aspect"] in DIFF_COMMON:
        d["common"] = DIFF_COMMON[d["aspect"]]
out = json.dumps({"studies": STUDIES, "differences": DIFFERENCES, "charts": CHARTS}, ensure_ascii=False, indent=1)
if not bad:
    here = pathlib.Path(__file__).parent
    (here.parent / "docs" / "data.json").write_text(out)   # read by the app
    (here / "hoce.json").write_text(out)                    # the extracted material
print("gagal:", bad)
