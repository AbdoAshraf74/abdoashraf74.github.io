# fahranalam04-cmd.github.io

Personal portfolio: one static page, no build step, served by GitHub Pages from `main`.

- `index.html`: four project cards. Each has a demo image, what the project is, three things it does, two numbers and Demo/Code links. Every number is copied from that project's README or `reports/` files.
- QueryPilot has no live demo, so its card shows a real prompt-injection case from `reports/redteam.json`.
- `styles.css`: the first version's art style (warm black, Instrument Serif, orange accent, a palette per project), two columns on desktop and one on phones. It respects `prefers-reduced-motion`.
- `assets/shots/`: cropped screenshots of each live demo (WebP).

Preview locally by opening `index.html` in a browser.
- `main.js`: light motion only (scroll reveals, count-up numbers, card tilt, terminal replay). Each effect runs once, none runs under `prefers-reduced-motion`, and the page is complete without it.
