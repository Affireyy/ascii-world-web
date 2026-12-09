# Ascii World website

The product site for Ascii World: a small Flask app with a live in-browser demo, a gallery of
recordings, install and update info, and privacy and terms pages.

## Run it

```bash
pip install -r requirements.txt --break-system-packages
python app.py                                   # http://127.0.0.1:8000
# production
gunicorn -w 2 -b 127.0.0.1:8000 app:app
```

Behind a tunnel or reverse proxy (cloudflared, nginx, Caddy), point it at `127.0.0.1:8000`.

## Settings (environment variables, all optional)

| Variable | Default | What it does |
|---|---|---|
| `SITE_URL` | empty | Public address, used for canonical links, the sitemap and social previews |
| `GITHUB_REPO` | `affireyy/ascii-world` | Where releases come from |
| `GITHUB_TOKEN` | none | Raises GitHub's API rate limit if you ever need it |
| `RELEASE_TTL` | `600` | Seconds to cache release info |
| `PORT` | `8000` | Port for `python app.py` |

## What the backend does

- `/` product page, `/privacy`, `/terms`, `/changelog` (releases pulled from GitHub)
- `/download` redirects to the newest stable `AsciiWorld.dmg`, or to the releases page if GitHub is unreachable
- `/api/latest` current version and size (cached; the visitor's browser never contacts GitHub)
- `/api/wallpapers` the wallpaper catalogue, from `wallpapers.py`
- `/healthz`, `/robots.txt`, `/sitemap.xml`, custom 404 and 500 pages
- A strict Content-Security-Policy: everything is served from this origin, no third-party requests

## Editing

- Wallpapers and their options: `wallpapers.py`. Previews are `static/previews/<id>.gif`.
- Privacy and terms text: `templates/privacy.html`, `templates/terms.html`. Update `POLICY_DATE` in `app.py` when you change them.
- The live demo scenes: `static/js/demo.js`.
