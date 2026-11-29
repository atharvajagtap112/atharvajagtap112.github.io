# atharvax.me — HTML/CSS/JS version

The Flutter web portfolio rebuilt as a plain static site. No framework and no build step.

## Run locally

```bash
cd html-site
python -m http.server 8000      # or: npx serve .
```

Open http://localhost:8000. ES modules don't load over `file://`, so you need a local server.

## Layout

```
index.html        page shell, SEO meta, JSON-LD, plain-HTML content for crawlers
css/style.css     all styles
js/main.js        state, layout, theme and device switching
js/data.js        ALL content (projects, experience, skills, links); edit here
js/scene.js       canvas background (Bombay skyline, sky, weather, birds, fireworks)
js/os.js          phone frame, boot, lock screen, home screen, app transitions
js/apps.js        About, Skills, Experience, Education, Achievements, Projects, Terminal, Dev Stats
js/cards.js       the four glass side cards + LeetCode heatmap
js/fx.js          ASCII ripple text, cosmic/ripple canvases, Rive wrapper
js/stats.js       GitHub + LeetCode fetches (LeetCode goes through the Cloudflare worker)
js/audio.js       synthesized city ambience
vendor/           Rive web runtime (self-hosted, no CDN)
assets/           icons, .riv animations, Minecraft font, profile photo
```

## Deploy to GitHub Pages (replaces the Flutter build)

Push the contents of this folder to the `gh-pages` branch, the same way the Flutter build used to go up. `CNAME` (atharvax.me) and `.nojekyll` are already included.

```bash
cd html-site
git init -b gh-pages
git add -A && git commit -m "Static site"
git remote add origin https://github.com/atharvajagtap112/<repo>.git
git push -f origin gh-pages
```

After it goes live, submit `https://atharvax.me/sitemap.xml` in Google Search Console.

## When you change content

Edit `js/data.js`. Also update the hidden `<main id="static">` block in `index.html`, because that's the text search engines read.
