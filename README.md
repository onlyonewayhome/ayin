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

Input 128 hexadecimal characters (whitespace ignored), interpreted as an
unsigned, big-endian 512-bit integer N. Let O=2^78, F=78!, M=F*O, B=2^512,
L=floor(B/M)*M. Reject N >= L. Otherwise D=N mod M, P=floor(D/O), R=D mod O.

In deck position i from 0 to 77: divide P by (77-i)! to choose the zero-based
index of the next remaining card, remove that card, and replace P with the
remainder. Orientation is bit i of R, least-significant bit first (0 upright,
1 reversed). This makes each complete deck configuration equally likely if
the 512 input bits are uniform.

Canonical order: Major Arcana 0–21, Strength VIII and Justice XI; then Wands,
Cups, Swords, Pentacles, each Ace through Ten, Page, Knight, Queen, King.
Show only the first three cards: Situation, Action, Outcome, with name and
orientation. No automated interpretation, yes/no scoring, or evaluation is performed. The reference is a separate, optional lookup; it can never affect selection.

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

The test runner uses built-in Node modules only. It independently inverts
the decoder, checks canonical order, all 78 single-bit orientations, boundary
rejections and 1,000 systematically spaced values, and validates presence,
format and uniqueness of the 78 card files, and all 468 contextual lookups. The fixtures are synthetic and
not genuine ANU randomness.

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
