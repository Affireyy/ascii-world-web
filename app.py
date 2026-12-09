"""Ascii World website: a small Flask app.

Run for development:   python app.py
Run in production:     gunicorn -w 2 -b 127.0.0.1:8000 app:app

Settings come from environment variables (all optional):
  SITE_URL        public address, used for canonical links and the sitemap
  GITHUB_REPO     owner/name of the project          (default affireyy/ascii-world)
  GITHUB_TOKEN    raises the GitHub API rate limit   (default none)
  RELEASE_TTL     seconds to cache release info      (default 600)
"""
import json
import os
import threading
import time
import urllib.error
import urllib.request
from datetime import date

from flask import (Flask, Response, abort, jsonify, redirect, render_template,
                   request, url_for)

from wallpapers import WALLPAPERS

REPO = os.environ.get("GITHUB_REPO", "affireyy/ascii-world")
SITE_URL = os.environ.get("SITE_URL", "").rstrip("/")
RELEASE_TTL = int(os.environ.get("RELEASE_TTL", "600"))
DMG_NAME = "AsciiWorld.dmg"          # the updater looks for exactly this file name
POLICY_DATE = "December 9, 2026"

app = Flask(__name__)
app.config["JSON_SORT_KEYS"] = False
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 86400


# --------------------------------------------------------------------------- releases

class ReleaseCache:
    """Fetches release info from GitHub on the server, so visitors' browsers never
    talk to GitHub just to load this site. Results are cached; if GitHub is down the
    last good answer is kept (stale-if-error)."""

    def __init__(self):
        self._lock = threading.Lock()
        self._data = None
        self._fetched = 0.0
        self._failed_at = 0.0

    def _get(self, path):
        headers = {"Accept": "application/vnd.github+json", "User-Agent": "ascii-world-site"}
        token = os.environ.get("GITHUB_TOKEN")
        if token:
            headers["Authorization"] = f"Bearer {token}"
        req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}", headers=headers)
        with urllib.request.urlopen(req, timeout=4) as resp:
            return json.load(resp)

    def get(self):
        now = time.time()
        with self._lock:
            fresh = self._data is not None and now - self._fetched < RELEASE_TTL
            backoff = now - self._failed_at < 60          # don't hammer GitHub while it is failing
            if fresh or backoff:
                return self._data
            try:
                releases = self._get("releases?per_page=15")
                stable = [r for r in releases if not r.get("draft") and not r.get("prerelease")]
                latest = stable[0] if stable else None
                self._data = {"latest": self._slim(latest) if latest else None,
                              "releases": [self._slim(r) for r in releases if not r.get("draft")]}
                self._fetched = now
            except (urllib.error.URLError, TimeoutError, ValueError, OSError):
                self._failed_at = now
            return self._data

    @staticmethod
    def _slim(r):
        dmg = next((a for a in r.get("assets", []) if a.get("name") == DMG_NAME), None)
        return {
            "version": (r.get("tag_name") or "").lstrip("v"),
            "name": r.get("name") or r.get("tag_name"),
            "prerelease": bool(r.get("prerelease")),
            "date": (r.get("published_at") or "")[:10],
            "url": r.get("html_url"),
            "notes": r.get("body") or "",
            "dmg_url": dmg["browser_download_url"] if dmg else None,
            "dmg_mb": round(dmg["size"] / 1048576, 1) if dmg else None,
        }


releases = ReleaseCache()
RELEASES_URL = f"https://github.com/{REPO}/releases"


# --------------------------------------------------------------------------- pages

@app.context_processor
def inject_globals():
    return {"repo": REPO, "repo_url": f"https://github.com/{REPO}", "releases_url": RELEASES_URL,
            "site_url": SITE_URL, "year": date.today().year}


@app.route("/")
def index():
    scenes = [w for w in WALLPAPERS if w["group"] == "Scenes"]
    planets = [w for w in WALLPAPERS if w["group"] == "Planets"]
    return render_template("index.html", wallpapers=WALLPAPERS, scenes=scenes, planets=planets)


@app.route("/privacy")
def privacy():
    return render_template("privacy.html", updated=POLICY_DATE)


@app.route("/terms")
def terms():
    return render_template("terms.html", updated=POLICY_DATE)


@app.route("/changelog")
def changelog():
    data = releases.get()
    return render_template("changelog.html", releases=(data or {}).get("releases", []), ok=data is not None)


@app.route("/download")
def download():
    """Sends people to the newest stable .dmg, or the releases page if GitHub can't be reached."""
    data = releases.get()
    latest = (data or {}).get("latest")
    if latest and latest["dmg_url"]:
        return redirect(latest["dmg_url"], code=302)
    return redirect(RELEASES_URL, code=302)


# --------------------------------------------------------------------------- JSON API

@app.route("/api/latest")
def api_latest():
    data = releases.get()
    latest = (data or {}).get("latest")
    resp = jsonify({"available": latest is not None,
                    "version": latest["version"] if latest else None,
                    "date": latest["date"] if latest else None,
                    "size_mb": latest["dmg_mb"] if latest else None,
                    "download": url_for("download")})
    resp.headers["Cache-Control"] = "public, max-age=300"
    return resp


@app.route("/api/wallpapers")
def api_wallpapers():
    resp = jsonify(WALLPAPERS)
    resp.headers["Cache-Control"] = "public, max-age=3600"
    return resp


@app.route("/healthz")
def healthz():
    return Response("ok\n", mimetype="text/plain")


# --------------------------------------------------------------------------- crawlers

@app.route("/robots.txt")
def robots():
    lines = ["User-agent: *", "Allow: /", "Disallow: /api/", "Disallow: /download"]
    if SITE_URL:
        lines.append(f"Sitemap: {SITE_URL}/sitemap.xml")
    return Response("\n".join(lines) + "\n", mimetype="text/plain")


@app.route("/sitemap.xml")
def sitemap():
    base = SITE_URL or request.url_root.rstrip("/")
    pages = [url_for(n) for n in ("index", "changelog", "privacy", "terms")]
    body = "".join(f"<url><loc>{base}{p}</loc></url>" for p in pages)
    xml = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{body}</urlset>'
    return Response(xml, mimetype="application/xml")


# --------------------------------------------------------------------------- errors & headers

@app.errorhandler(404)
def not_found(_):
    return render_template("404.html"), 404


@app.errorhandler(500)
def server_error(_):
    return render_template("404.html", error=True), 500


@app.after_request
def secure(resp):
    # Everything is served from this origin: no third-party scripts, fonts, images or trackers.
    resp.headers.setdefault("Content-Security-Policy",
        "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; "
        "connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    resp.headers.setdefault("Permissions-Policy", "geolocation=(), camera=(), microphone=()")
    return resp


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "8000")), debug=bool(os.environ.get("DEBUG")))
