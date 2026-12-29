# Three verdicts, one hypothesis

How three freshwater studies interpret, operationalize and test the **biotic resistance hypothesis**: a diverse native community resists invaders better than a poor one.

**Application:** https://sayamrina.github.io/three-verdicts/

![Comparison view](screenshots/compare.png)

![Search results opened at their passages, with PDF page links](screenshots/passage.png)

![Phone layout](screenshots/mobile.png)

## How to use the app

The button **How to use this app** under the title opens a fuller guide inside the app: common tasks step by step, what each part of the page shows and how to read the results.

- **Pick a question.** One tap sets the view: *Everything*, *Counted differently*, *Different conditions*, *Asked differently* or *What they found*.
- **Pick studies.** Each verdict card has a switch; compare two or all three.
- **Fine-tune under "More filters".** Show only Hypothesis, Operationalization, Context or Evidence rows; highlight *Counted differently*, *Different conditions* or *Asked differently* differences (the labels beside each row and on each explanation card work as shortcuts); show passages that support, contradict or are neutral about the hypothesis.
- **Search.** Type a word; matching passages open and the word is marked.
- **Numbers.** The *Numbers* section has two charts: how many sampling units each study used, and the p-value of each reported test. Tap a dot to open the table or passage it comes from in the paper reader; *Show as table* gives the same values as text. Effect sizes are not compared, because the three studies measure different things.
- **Counted differently, or asked differently?** In *Differences*, each row is one difference in plain words, with the three studies' answers listed under it. The counts at the top filter by kind: *Counted differently* (measurement), *Different conditions* (context) and *Asked differently* (meaning). Switch to *Counted the same way* to see which differences disappear and which stay. *Why we class it this way* lists the passages with PDF page links.
- **Evidence at a glance.** Each study card counts its evidence passages as Supports, Neutral or Contradicts. Tap a count to show only those passages for that study; *Reset* brings everything back.
- **Trace.** Open *Passages* in any cell for the quote, its section, a link to the PDF page and a button that copies the citation. Open *Figures and tables* for the figure or table that carries the finding, its caption, what it shows and a link to its PDF page.
- **Read the paper.** A *PDF page* link opens the paper inside the app, on that page, with the quoted text highlighted. The reader has Back, Share (a link to that page), Download, a link to the original article, previous and next page, zoom and a highlight switch. On a phone, swipe sideways to turn the page.
- **Share.** Every filter is stored in the URL ("Copy link to this view").

The app is static HTML, CSS and JavaScript with no build step (about 25 kB compressed, data included); the only third-party code is PDF.js for the paper reader. It follows the system light or dark setting and works with keyboard and touch.

## The hypothesis

**Biotic resistance hypothesis.** Hi Knowledge, the Invasion Biology Hypothesis Network (Jeschke & Heger, eds., *Invasion Biology: Hypotheses and Evidence*, CABI, Wallingford, 2018), states it as: *"An ecosystem with high biodiversity is more resistant against non-native species than an ecosystem with lower biodiversity."* The idea goes back to Charles Elton's book *The Ecology of Invasions by Animals and Plants* (Methuen, London, 1958). A community with many native species uses more of the available resources, so fewer gaps remain for a newcomer to settle in.

The expert sheet for this hypothesis ([Hi-K_Biotic_resistance.xlsx](https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Biotic_resistance.xlsx)) lists 173 rows of studies, each labelled Supported, Questioned or Undecided. Sixteen rows have a freshwater habitat (8 Supported, 5 Questioned, 3 Undecided; one of them also covers marine habitats). The three studies below come from that list.

The hypothesis is hard to test because studies define "diversity" and "invasion success" in different ways and work at different scales. The app shows exactly that.

## The three studies

| Study | Design | Label in the Hi Knowledge sheet | Our reading |
|---|---|---|---|
| Michelan, Thomaz & Bini (2013), *PLoS ONE* 8: e60004. [doi](https://doi.org/10.1371/journal.pone.0060004) (CC BY) | Greenhouse experiment with aquatic macrophytes | Supported | Partly supports |
| Fernandes, Teixeira & Thomaz (2013), *Acta Limnol. Bras.* 25: 202–209. [doi](https://doi.org/10.1590/s2179-975x2013000200011) (CC BY-NC) | Field survey, eight streams | Undecided | Neutral |
| Leprieur et al. (2008), *PLoS Biology* 6: e28. [doi](https://doi.org/10.1371/journal.pbio.0060028) (CC BY) | Global database of river basins | Questioned | Does not support |

Expert labels: [Hi Knowledge biotic resistance sheet](https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Biotic_resistance.xlsx).

## Extracted material

Where each part of the framework appears in the papers. Page numbers are PDF pages of the open-access versions. The quotes and the one-line readings of each figure or table are in [`data/hoce.json`](data/hoce.json).

**Michelan et al. 2013**

| Part | Text | Figure or table |
|---|---|---|
| Hypothesis | Introduction, p. 2 | - |
| Operationalization | Methods, Experiment 1, p. 2 (two passages) | - |
| Context | Methods, p. 2 | - |
| Evidence | Results, Experiment 1, p. 3; Discussion, p. 6; Discussion, p. 7 | Table 1, p. 4; Figure 1, p. 4; Figure 2, p. 5 |

**Fernandes et al. 2013**

| Part | Text | Figure or table |
|---|---|---|
| Hypothesis | Introduction, p. 2 | - |
| Operationalization | Methods, p. 2 | - |
| Context | Methods, p. 2 | Figure 1, p. 3 |
| Evidence | Results, p. 4; Discussion, p. 5; Conclusion, p. 6 | Table 1, p. 4; Figure 3, p. 5 |

**Leprieur et al. 2008**

| Part | Text | Figure or table |
|---|---|---|
| Hypothesis | Abstract, p. 1 | - |
| Operationalization | Introduction, p. 2; Materials and Methods, p. 6 | - |
| Context | Materials and Methods, p. 6 | Figure 1, p. 3 |
| Evidence | Discussion, p. 3 | Table 1, p. 4; Table 2, p. 4 |

## Methodology

**Selection.** Candidates came from the freshwater entries of the expert sheet and from a literature search. We kept studies with open full text, different designs and different expert labels. The freshwater entries of the expert sheet date from 2001 to 2015, so the chosen studies (2008, 2013, 2013) are not recent; newer papers have no expert label to compare with.

**Extraction (HOCE).** For each study we recorded Hypothesis, Operationalization, Context and Evidence, with verbatim quotes. A script (`data/build.py`) checks that every quote, every figure or table caption and every number in the charts occurs in the publisher PDF and records the PDF page. This shows that a quote exists, not that it supports our reading.

**Comparison.** Each difference is classed as *measurement* (another yardstick for the same idea), *context* (other conditions or scale) or *meaning* (another question under the same name). The classification is ours. The switch *Counted the same way* is a thought experiment: it shows that the two measurement differences disappear when the yardstick is shared, and that the context and meaning differences remain. The shared yardstick wording is ours, not a claim from the papers. Each difference lists the passages it rests on, with PDF page links.

**Main result.** The studies ask about different arrows: whether natives limit an invader's growth (Michelan), whether natives do worse where an invader dominates (Fernandes), and whether richer river basins hold fewer non-native species (Leprieur). Their labels therefore do not contradict each other directly.

**Cautions.**
- Michelan: richness is related to sprout length (p = 0.015) and root biomass (p = 0.026), not aboveground biomass (p = 0.657). The richness experiment includes trays without native plants; we did not test how much the effect depends on them.
- Fernandes: the authors state that their design cannot separate resistance from invader impact.
- Leprieur: 1,055 basins are mapped, the statistics use 597. "No relationship" (rs = −0.034, p = 0.400) is a null result, not evidence of facilitation.
- Two of the three studies share a research group and an invasive species. This helps comparison and narrows generality.
- The expert sheet codes Michelan as "Terrestrial"; the paper studies aquatic macrophytes.

## Third-party material

The three papers are included in `docs/papers/` so the reader works offline from the page. Michelan et al. 2013 and Leprieur et al. 2008 are published under CC BY, Fernandes et al. 2013 under CC BY-NC; the copyright stays with the authors and journals (see the DOI links above). The reader uses [PDF.js](https://github.com/mozilla/pdf.js) (Apache License 2.0), copied unchanged into `docs/vendor/pdfjs/` with its license file.

## Run locally

```bash
python3 -m http.server -d docs [port]
```

To rebuild the data, put the three PDFs (`michelan.pdf`, `fernandes.pdf`, `leprieur.pdf`) in a folder and run `PDF_DIR=<folder> python3 data/build.py` (needs `pdftotext`).

## AI tools

| Tool | Used for | How it was used and checked |
|---|---|---|
| Zotero | Literature screening and review | Imported the papers into staged collections and removed duplicates; screened titles and abstracts with colored tags; recorded key points of the included PDFs in notes and annotations; exported the results as CSV for Excel |
| Claude Code (Anthropic) | Support for coding and drafting the HOCE extraction | Every HOCE quote was read against the papers; a script matches every quote to the publisher PDF |

To ensure accuracy and prevent hallucinations, all AI-assisted extractions and data were manually verified against the original full-text PDFs by the primary researcher before inclusion in the app.

