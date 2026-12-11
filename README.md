# fahranalam04-cmd.github.io

Personal portfolio: one static page (HTML, CSS, vanilla JavaScript), no build step, served by GitHub Pages from `main`.

- `index.html`: content. Every number on the page is copied from the linked repo's README or `reports/` files.
- `main.js`: the hero pendulum records every frame on a fixed 60 Hz clock, so holding rewind retraces its exact path. The project panels carry small canvas illustrations (a Raft election you can crash, a terminal replaying cases from QueryPilot's `reports/redteam.json`, an A/B peeking simulation), each labelled as an illustration next to the real, fixed results.
- Canvases pause when off screen or when the tab is hidden.
- Works without JavaScript and respects `prefers-reduced-motion`; both fall back to screenshots and a still pendulum.
- `assets/shots/`: screenshots of each project's live demo.

Preview locally by opening `index.html` in a browser.
