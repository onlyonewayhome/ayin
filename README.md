# Ayin — Quantum Tarot
Standalone private-deployment source package.

- Algorithm: `ayin-rws-1.0` (unchanged across releases)
- Application edition: reference library 1.0 (editorial draft), based on previous revision `e059ea6fbe926e003705c43a89020ab7cfded5e8`
- Optional static reference: 468 contextual entries, all 78 cards and both orientations
- All 78 historical Rider–Waite–Smith artwork images bundled locally
- No framework, package installation, build, backend, database, telemetry, or AI service required

## Quick start: a private local instance

Extract the archive, then run these commands from the extracted
`ayin-quantum-tarot` directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open http://localhost:8000 in a modern browser. This binds to loopback only,
so it is accessible on the machine running the server, not across your LAN.
Don't open index.html directly with file:// because browser restrictions may
prevent module imports and loading the complete deck.

## Deploy on your own private server

Configure your existing trusted static server or reverse proxy to serve the
contents of `public/` at your preferred URL. Set the default document to
`index.html`. No build step is needed. Serve `.mjs` as JavaScript
(`text/javascript` or `application/javascript`) and `.webp` as
`image/webp`. Preserve the relative paths and all 78 card files.

For access from another device, use a private network or VPN/reverse proxy
with access controls you trust, ideally HTTPS. Do not expose an unauthenticated
server publicly just to access it on your own devices. If serving via remote
hosting, enforce private access at the hosting layer; the application itself
is a static site and does not implement authentication. The hosting
environment and browser must be trusted.

The website includes links to external documentation, but does not load
third-party scripts, fonts, card images, or analytics. The optional live
quantum request is sent directly from your browser to ANU. If configuring a
Content-Security-Policy, permit same-origin scripts, styles and connections,
`blob:` in img-src (card artwork is held in in-memory blob URLs), and
`https://api.quantumnumbers.anu.edu.au` in connect-src for live requests.
Do not block the local card asset fetches.

## Quantum Numbers API

The only live provider is ANU Quantum Numbers:
https://quantumnumbers.anu.edu.au/documentation

After setting your intention, enter your own API key. The app requests 64
unsigned bytes and supplies your key in the x-api-key header. It is not
hardcoded or written into persistent application storage or export files.
The browser contacts ANU directly; the key is not sent to the static host.
The key can be seen by the browser and ANU, so never publish it in source.

Live retrieval has not been independently verified against the production
API. Browser cross-origin restrictions, authorization, rate limits, or
network failure may prevent a request. In that case, manually paste 128
hexadecimal characters from your genuine ANU data source. No key is required
for manual input. Manual data's origin and freshness are not verified. No
pseudorandom fallback exists.

The site preloads all 78 face images and attempts to load the entire optional reference JSON before enabling intention-setting;
card reveals and enlargements use in-memory blob URLs rather than requesting
the three selected card images from your host. Reset drops reading references,
empties the relevant DOM and fields, and revokes pending export object URLs.
This is not a guarantee of forensic erasure from browser/OS memory, downloads,
or browser developer tools. JSON exports exclude the question unless you opt in.
Treat exports as private: their quantum value reproduces the entire oriented deck.
ANU knows the random bytes it returns and could reconstruct the draw if it knows
the protocol. Ayin does not send your question to ANU. Browser extensions,
cloud-assisted spellcheck, browser history and forensic memory are outside
the scope of the app privacy guarantees; use a trusted browser and disable
cloud-assisted spelling if that matters to you.

## Exact encoding protocol

With `ayin-rws-1.0`, the same accepted number always produces the same card
order and orientations. Neither the question nor the reference library affects
the draw. Ayin reveals only the first three cards, in order: **Situation**,
**Action**, **Outcome**. It does not interpret or score the reading.

**To replay a draw**, copy the **Hex** value from the quantum record or the
`quantumHex` value from the JSON export. Start a new reading, set your intention,
paste the value into the hexadecimal field and choose **Decode the deck**.
You do not need the original question or an API key.

### How the decoder works

Use exact integer arithmetic throughout. `floor` rounds down, `mod` returns
the remainder, `^` denotes exponentiation and `!` denotes factorial.

1. **Read the input.** Remove whitespace. Require exactly 128 hexadecimal
   digits, including leading zeros. Interpret them as an unsigned, big-endian
   512-bit integer `N`.
2. **Count the possible decks.** There are `78!` card orders. Each order has
   `O = 2^78` possible patterns of upright and reversed cards. This gives
   `M = 78! × O` complete deck configurations.
3. **Reject the leftover range.** Set `L = floor(2^512 / M) × M`. If `N ≥ L`,
   discard the input and obtain a fresh value. Otherwise, the configuration
   rank is `D = N mod M`. The accepted range contains a whole number of blocks
   of size `M`, so each configuration is equally likely if the input is uniform.
4. **Separate order from orientation.** The permutation rank is
   `P = floor(D / O)`. The orientation mask is `R = D mod O`.
5. **Build the deck.** Start with the ordered list below. For each position
   `i` from 0 through 77, divide `P` by `(77 − i)!`. Use the integer quotient
   as a zero-based index into the remaining list. Remove the selected card,
   place it at position `i` and replace `P` with the remainder.
6. **Orient each card.** Bit `i` of `R` sets the orientation at position `i`:
   `0` means upright and `1` means reversed. Read the exported 78-bit
   `orientationMask` from right to left, starting with the first card.

**Starting order:** Major Arcana 0–21 (Strength VIII, Justice XI), then
Wands, Cups, Swords and Pentacles. Each suit runs from Ace through Ten,
then Page, Knight, Queen and King.

**Check the result:** 128 zeros produce the starting order with every card
upright. Change only the last digit to `1` and only The Fool is reversed.
These examples are test inputs, not fresh random draws.

### Why the draw is fair

**Each specific three-card spread, including order and orientations, has
probability 1 in 3,651,648.** This assumes that every 512-bit input is equally
likely, retries use fresh independent inputs and the first accepted draw is
kept. Randomness alone does not imply uniformity.

1. **Every configuration rank has the same number of inputs.** Let
   `q = floor(2^512 / M) = 3,917,486,188,113,163`. The accepted range is
   `0 ≤ N < q × M`. For every rank `D` from `0` to `M − 1`, exactly `q`
   inputs produce it: `D`, `D + M`, …, `D + (q − 1) × M`. Each rank therefore
   has probability `q / (q × M) = 1 / M` given acceptance. Retrying a rejected
   input independently leaves that distribution unchanged.
2. **Each rank describes exactly one distinct deck.** Division by `2^78`
   pairs each order rank with every 78-bit orientation mask exactly once.
   With `k` cards left, the `k!` order ranks split into `k` equal blocks of
   `(k − 1)!` ranks. Each block chooses a different next card. Within that
   block, the remainder runs through every possible rank for the remaining
   cards. Repeating down to the last card gives each permutation exactly once.
   Each mask likewise gives one distinct set of orientations.
3. **Every spread has the same number of completions.** Fix any three distinct
   cards in order and their orientations. The other 75 cards can appear in
   `75!` orders with `2^75` orientation patterns. The probability is therefore
   `(75! × 2^75) / (78! × 2^78) = 1 / (78 × 77 × 76 × 8)`.

This counting argument proves the distribution of the specified algorithm.
The tests below check the implementation against it. Neither the proof nor
the tests certify the source of a particular input or rule out selective redraws.

## Traditional reference library

After a card is revealed, its optional **View traditional meaning** button
opens a reference containing general orientation-specific symbolism and exactly
one contextual entry for the card's actual spread position. Action describes
the symbolic nature of proceeding, not what the reader should do. Outcome is
symbolic and conditional, not a prediction. The reference is never shown before
the relevant card is revealed. It does not read or analyze the question.

`public/reference.json` is the complete, locally bundled static dataset. The
source baseline is A. E. Waite’s *The Pictorial Key to the Tarot*, Part III,
sections 2–4, especially section 3 for the majors and sections 2 and 4 for the
minors. The text is selected thematic paraphrase rather than a complete
transcription, and the contextual entries are original editorial adaptations
prepared with AI assistance at development time. They are not quotations from
Waite or consensus definitions. Joan Bunning’s Lesson 11 informs the separation
of card symbolism from spread position. Greer and Pollack are further reading;
their full books were not reviewed card-by-card for this edition. See
`reference/METHODOLOGY.md` for editorial choices and review limits.

Reference data is loaded as a single same-origin JSON file before intention
setting. There is no AI service, no question-specific text generation, no
card-specific fetch, and no reliance on the optional library for drawing. If
loading fails, the oracle still works with no reference buttons. Source links
are opened only on explicit user action. Exports include `referenceVersion`
when the library was loaded, but do not export reading interpretations or
change any deck encoding. Existing quantum records remain reproducible.

For editing, modify `reference/entries.txt` then run `node reference/build.mjs`
from the package root; it checks row order against the immutable deck and
regenerates the JSON. Then rerun the tests and regenerate checksums if needed.

## Verify the package

From the extracted root with Node.js installed:

```sh
node test.mjs
```

The tests use built-in Node modules and deterministic inputs, not live ANU data.
They check the exact counts above, rejection boundaries, all 78 orientation
bits and 1,083 inverse-rank round trips. They also probe both ends of all
3,081 next-card choice ranges with a fixed starting prefix, compare identical
offsets in the first, middle and last accepted blocks, and check one third
card for each of the 6,006 ordered opening pairs. The suite also validates
the 78 artwork files and 468 contextual lookups.

For a slower check of **every ordered triple of distinct cards**, run:

```sh
node test.mjs --all-triples
```

This independently lists all 456,456 triples and checks one representative
input per triple against the production decoder. It cycles through the eight
orientation patterns across triples. It does not enumerate every orientation
for each triple, every possible remaining deck or every 512-bit input.

You can also verify file checksums with `sha256sum -c SHA256SUMS` on Linux
or `shasum -a 256 -c SHA256SUMS` on macOS.

The optional UI regression checks use a simulated DOM with a mocked fetch:

```sh
node reference/ui-test.mjs
node reference/ui-test.mjs --fail-reference
```

These are not browser visual tests. See REVIEW.md for testing limitations.

## Layout

- public/index.html: complete interface and protocol documentation.
- public/style.css: responsive presentation, and 3D card reveal.
- public/app.mjs: initialization, private artwork preload, intention, API,
  user interaction, and JSON export.
- public/oracle.mjs: exact deterministic decoder.
- public/reference.json: complete static reference dataset.
- public/reference.mjs: validation and position-aware lookup.
- reference/: editable source rows, deterministic build and simulated UI test.
- public/cards/: 00.webp through 77.webp, plus LICENSE.txt.
- test.mjs: standalone decoder and asset checks.
- SHA256SUMS: checksums of the hosted files.

## Artwork credits

Historic artwork illustrated by Pamela Colman Smith, first published in
1909. Holly Voley scans via Wikimedia Commons, packaged by Taro's Tarot.
See public/cards/LICENSE.txt for provenance and public-domain information.
Source archive: https://cdn.tarostarot.com/downloads/tarot-card-images-1909-v1.zip
