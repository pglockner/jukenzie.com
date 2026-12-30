# jukenzie.com

The Jukenzie website, served by GitHub Pages from `main` at the repo root.
Plain HTML and CSS, no build step.

| Path | What |
|---|---|
| `index.html` | Home: who Jukenzie is, and links to the projects in four sections (Phone and tablet, Desktop, For the terminal, Diversions) |
| `soapcap/` | Soapcap's download page (its own styles; the Download button follows GitHub's latest release, so a release needs no edit here) |
| `soapcap-relay/` | Soapcap Relay's download page, made after Soapcap's (its own styles; the version and Beta badge follow GitHub's latest release); `transcript.webp` and `transcript-dark.webp` are its picture of the app, with made-up text |
| `matchsticks/` | Matchsticks' page, which is its App Store support URL |
| `matchsticks/privacy/` | Matchsticks' privacy policy, its App Store privacy URL |
| `radio-globe/` | Sweep Radio's page for testers; its Android button starts an email to support@jukenzie.com asking to join the closed test on Google Play (the sender's Google account is then added to the test's list in Play Console by hand), and its "Join the iPhone test" button is TestFlight's public link |
| `radio-globe/privacy/` | Sweep Radio's privacy policy, the privacy URL for TestFlight and both stores |
| `radio-globe/blocked.json` | The stations Sweep Radio leaves out, which the app fetches from here; change it with `tool/block` (see below) |
| `tool/` | `block` and `check`, for that list, and `attract/`, which records the game's loop for the home page (see below for both) |
| `plim/` | plim's download page; its version, file links and the commands for setting up a download come from the latest release in `pglockner/plim`, read from GitHub in the visitor's browser (without an answer, the links go to the release page), so a release needs no edit here. `video.mp4` is the video at the top, 29 seconds with sound (music by VelarioMusic, via Pixabay), `poster.webp` its still, and `preview.png` the picture for shared links |
| `scry/` | scry's page: overview, examples, install instructions, and a silent demo video (`demo.mp4` + `poster.webp`, converted from the repo's demo GIF; `preview.jpg` for shared links) |
| `ghostty-bg/` | ghostty-bg's page: overview, WebP screenshots (`jellyfish.webp`, `picker.webp`, `orchid.webp`, `lake.webp`, `hearth.webp`; `preview.jpg` for shared links), install instructions and examples |
| `soapcap-cli/` | Soapcap for the terminal's page: requirements, legal notice pointer, overview, install instructions, and a link to the Mac app at `soapcap/` |
| `passage/` | Passage, a small green-on-black wireframe maze game in a single HTML file (its own styles), plus `preview.webp` for the home page and `preview.png` for shared links |
| `boing/` | Boing, a real-time 3D Amiga Boing ball study using vendored Three.js (`vendor/three/`, with its license), plus `preview.webp` for the home page and `preview.jpg` for shared links |
| `let-slip/` | Let Slip the Dog, an arcade game in glowing lines: plain JavaScript modules drawn with WebGL 2, its sounds made in the browser, one folder per stage (its own styles), plus `preview.webp` and the silent loop `attract.mp4` for the home page, and `preview.jpg` for shared links. `?play=lawn` in the address plays one stage by itself, and `?tune` opens a panel (key `~`) for its numbers; nothing on the site links to either |
| `tests/let-slip/` | The game's tests, and the simulated players they use (see below) |
| `404.html` | The page Pages shows for a missing address (root-relative links, since it is served at any depth) |
| `jukenzie.jpg`, `icon.png` | The home page's picture, and the site icon cut from it |
| `style.css` | Styles for every page except Soapcap, Soapcap Relay, Passage, Boing and Let Slip the Dog |
| `home-link.js` | Makes links to the home page go back through history when they can; loaded by every page below the home page (see below) |
| `attract.js` | Plays Let Slip the Dog's loop in its card on the home page, with a button to stop it (see below) |
| `count.v5.js` | GoatCounter's visit counter, loaded by every page (see below) |
| `CNAME` | The custom domain, `jukenzie.com` |
| `.nojekyll` | Tells Pages to serve the files as they are, without a Jekyll build |

Every page below the home page (not `404.html`) opens with a link back to
the home page, "← Jukenzie" (`<nav class="site-nav">` in `<main>`, styled in
`style.css` and in Soapcap's, Soapcap Relay's and Boing's own styles; above the monitor frame
in Passage; in Let Slip the Dog only on the title and the pause, since the game
fills the window); a new page needs that line, as well as the `home-link.js` and
GoatCounter script lines (see below).

When the home page is an earlier entry in the tab's history, `home-link.js`
sends that link (and any other link to the home page) back to it, so the
browser restores the page where the visitor left it. Otherwise it is a plain
link. Pages fade into each other with a cross-document view transition. Both
pages need its rule, `@view-transition`, which is in `style.css` and in
Soapcap's, Soapcap Relay's, Passage's, Boing's and Let Slip the Dog's own styles.

DNS is at Porkbun: four A records for `jukenzie.com` (185.199.108–111.153)
and a `www` CNAME to `pglockner.github.io`. They point at GitHub Pages, not at
this repo; the `CNAME` file and the repo's Pages settings claim the domain.
Mail, such as support@jukenzie.com, goes through Porkbun's email forwarding:
MX records to `fwd1.porkbun.com` (10) and `fwd2.porkbun.com` (20), and an SPF
record, `v=spf1 include:_spf.porkbun.com ~all`. There is no DMARC record.

Visits are counted by GoatCounter, site code `jukenzie`
(https://jukenzie.goatcounter.com). Every page loads `/count.v5.js`, which
sends its counts to `https://jukenzie.goatcounter.com/count` (the
`data-goatcounter` attribute on the script tag). The script is served from
this site because content blockers often block GoatCounter's own script
host, gc.zgo.at. It is GoatCounter's count.js version 5, copied unchanged from
https://gc.zgo.at/count.v5.js (the same file as `public/count.v5.js` in
`arp242/goatcounter`); a copy is the right one if its SHA-384 matches the
integrity hash for v5 at https://www.goatcounter.com/help/countjs-versions,
which `openssl dgst -sha384 -binary count.v5.js | openssl base64 -A` prints.
To move to a newer version, replace the file and change the `src` on every page.
On `plim/`, the download links also count clicks as GoatCounter events named
`plim-download-…`. GoatCounter doesn't count visits from localhost, so local
previews don't count.

## Taking a station out of Sweep Radio

`tool/block <station id>`, with the ID from a report, shows the station and
asks; on `y` it opens a pull request that adds it to `radio-globe/blocked.json`
and merges it. `--stream host:port/path` blocks a stream address instead, and
`--site example.org` a broadcaster's domain with its subdomains. `--undo`
before or after takes an entry off again. It needs `uv` and a signed-in `gh`,
and works from `origin/main`, leaving whatever is checked out as it is. If
`main` moves while it waits, it publishes nothing and says to run it again.

The file can also be edited on github.com, then merged by pull request:

```json
{"version": 1, "blocked": [{"id": "00000000-0000-4000-8000-000000000000", "since": "2027-01-09"}]}
```

`tool/check`, which GitHub runs on each pull request, refuses an entry the
app would not act on, and a privacy policy without the day it took effect.
The rules for an entry are the app's own, and `tool/test_blocklist.py` runs the
odd cases in `tool/block_list_cases.json` through them; the app runs a copy of
the same file, so change the two repositories together. The file is public: an entry and its date, never who asked or why. Releases
of the app up to 0.21.0 (73) don't read it.

## Let Slip the Dog on the whole screen

The button in the top right corner, and key F, use the browser's fullscreen
(`let-slip/shared/whole.js`). Going in or out pauses play. In fullscreen,
Escape belongs to the browser, so it leaves fullscreen, and with that pauses;
P pauses without leaving. Safari on an iPhone has no fullscreen for pages, so
there the pause suggests the Home Screen instead: opened from there, the game
has no browser bars. `let-slip/app.webmanifest` and the `apple-mobile-web-app`
lines in the page are for that. The page keeps out of the notch by itself, as
long as its viewport line has no `viewport-fit=cover`.

## Let Slip the Dog's tests

`bun test --parallel=4 --timeout 60000 tests/let-slip`, from the repo root,
plays the game's rules with simulated players, without a browser. It takes
about a minute on an M-series Mac. GitHub runs it on pull requests that change
the game, `attract.js`, the tests or `.github/workflows/let-slip.yml`, and on no
others. After a change to a mixer, a number or a rule, `tests/let-slip/stock.js`
says how to check again which mixes may be played.

## Let Slip the Dog's loop on the home page

`let-slip/attract.mp4` is 15 seconds of the real game, without sound: the leap
past the robot, asleep under the title and off, a bark at the meeting, the
sprinkler, three turns and lying down, and the run back into the leap. It shows
nothing of how the game ends. `attract.js` fetches it when the card comes near
the screen and plays it while the card is in view; with Reduce Motion, a data
saver or no JavaScript, the still picture (`preview.webp`) stays.

`CHROME=/path/to/chromium bun tool/attract/record.js` records it again, without
a window, in about a minute; it needs ffmpeg. The scenes are in
`tool/attract/scenes.js`. The loop begins and ends at the moment of the still
picture, so after a new still picture, or a change to how the dog runs or jumps
or to the first base, the numbers in `LEAP` there have to be found again.

## Previewing

Preview locally with any static server from the repo root, for example
`python3 -m http.server`, then open http://localhost:8000 (that server
doesn't use `404.html`; open http://localhost:8000/404.html to see it).
