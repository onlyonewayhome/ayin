# Ayin traditional reference — editorial methodology

Edition: `ayin-reference-1.0-draft`. This is a reviewable static editorial draft, not a definitive or certified interpretation of tarot.

## Evidence and provenance

* Primary source: A. E. Waite, *The Pictorial Key to the Tarot* (first published 1910; digitized later edition), Part III, [sections 2–4](https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3). The Major Arcana divinatory list (§3) and the individual Minor Arcana entries (§2) were consulted for all 78 identities, supplemented by §4 where noted. Waite sometimes gives inconsistent alternatives and explicitly treats many divinatory allocations as arbitrary. The reference does not claim that he authored our three-card spread or any contextual entry.
* Method: Joan Bunning, [Lesson 11: Interpreting a Single Card](https://learntarot.com/less11.htm), distinguishes card, position, circumstances and personal response. Ayin supplies only the first two layers, as fixed references, not the combined interpretation.
* Further reading: Mary K. Greer, *The Complete Book of Tarot Reversals*, [publisher page](https://www.llewellyn.com/product.php?ean=9781567182859); Rachel Pollack, *Seventy-Eight Degrees of Wisdom*, [publisher page](https://redwheelweiser.com/book/seventy-eight-degrees-of-wisdom-9781578636655/). Their published texts were not independently reviewed card-by-card; the dataset does not claim to reproduce or reconcile them. No modern guide text was copied wholesale.

## Editorial procedure

For each canonical card ID, retain a short orientation-specific set of selected symbolic themes, expressed as paraphrase rather than an exhaustive transcription. Write three original contextual applications for each orientation: Situation (underlying conditions), Action (nature of proceeding, not advice), Outcome (potential symbolic consequences, not a guaranteed future event). Do not score, classify as yes/no, combine the cards, read the user’s question, or treat the reference as an instruction to act. Negative and favorable themes both remain available. The text was drafted with AI assistance at development time and is static, versioned and inspectable; absence of runtime AI does not eliminate editorial subjectivity.

The historical vocabulary is generalized for impersonal decision questions; archaic gender, appearance, medical, literal death and other highly specific fortune-telling assignments are not reproduced. This is intentional selection, not a claim that the historical text contains only these themes. Later symbolic vocabulary and imagery-based extrapolation are editorial additions; consult the original for full details. Source section and card heading are stored in each record. Where particularly important, a note identifies the divergence or a missing reversal. For example:

- The Fool: Waite's divinatory text emphasizes folly and excess; exploration and beginnings are an imagery-based extension.
- Two of Cups: §2 has no distinct reversed list; §4 gives passion. The possibility of uneven reciprocity is an editorial extension. Mark this in the entry.
- Three of Wands and Eight of Cups: Waite's reversed meanings can be favorable (relief and joy respectively).
- Four of Wands: the historical reversed theme retains prosperity; reversal is not substituted with generic negativity.
- Wheel of Fortune reversed: Waite emphasizes increase and excess rather than a simple unfavorable turn.
- The Devil reversed: this edition retains Waite's themes of weakness and blindness; it does not substitute the later common release-from-bondage interpretation.

There are competing reversal systems and no single authoritative matrix of 468 meanings. A full independent review by a knowledgeable tarot historian/practitioner, especially against modern books, is recommended before treating this draft as a settled reference. Mechanical completeness tests are not certification of symbolic accuracy.

## Reproducibility and scope

The source rows are in `entries.txt`, one row per canonical ID, with general and position-specific text for both orientations. `build.mjs` checks names against the original oracle, generates `public/reference.json`, and supplies stable source metadata. Every entry can be reviewed outside the app. No randomness or AI is used for reference retrieval. A card is selected exclusively by the existing oracle; the reference uses card ID, orientation and spread position only, after revelation. The reference does not change any algorithm constant, card order, permutation or orientation convention.
