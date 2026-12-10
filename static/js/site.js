// Page behavior: nav, release version, gallery tabs, copy buttons, reveal-on-scroll.
// Nothing here stores anything in the browser or talks to any server except this site.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // mobile nav
  const toggle = $('#navToggle'), links = $('#navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', e => { if (e.target.closest('a')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });
  }

  // latest version, asked of our own server (which asks GitHub and caches it)
  fetch('/api/latest').then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.available) return;
    const text = `v${d.version}` + (d.size_mb ? ` · ${d.size_mb} MB` : '');
    ['dlVersion', 'dlVersion2', 'dlVersion3'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = text; });
    $$('.dlv').forEach(el => { el.textContent = d.version; });
  }).catch(() => {});

  // gallery
  const dataEl = $('#wallpaperData');
  if (dataEl) {
    const list = JSON.parse(dataEl.textContent);
    const byId = Object.fromEntries(list.map(w => [w.id, w]));
    const tabs = $$('.tab'), img = $('#shotImg'), miss = $('#shotMissing');
    const name = $('#shotName'), blurb = $('#shotBlurb'), opts = $('#shotOpts'), tags = $('#shotTags'), panel = $('#panel');

    const chips = (label, items) => {
      const wrap = document.createElement('div');
      const l = document.createElement('p'); l.className = 'opt-label'; l.textContent = label; wrap.appendChild(l);
      const row = document.createElement('div'); row.className = 'opt-list';
      items.forEach(t => { const s = document.createElement('span'); s.textContent = t; row.appendChild(s); });
      wrap.appendChild(row); return wrap;
    };

    function show(id, focus) {
      const w = byId[id]; if (!w) return;
      tabs.forEach(t => { const on = t.dataset.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panel.setAttribute('aria-labelledby', 'tab-' + id);
      miss.hidden = true;
      img.hidden = false;
      img.src = '/static/' + w.gif;
      img.alt = `Animated ${w.name} wallpaper`;
      name.textContent = w.name;
      blurb.textContent = w.blurb;
      opts.replaceChildren();
      if (w.options && w.options.length) opts.appendChild(chips(w.options_label || 'Options', w.options));
      if (w.extra) opts.appendChild(chips(w.extra_label || 'More', w.extra));
      if (w.options_note) { const p = document.createElement('p'); p.className = 'muted small'; p.textContent = w.options_note; opts.appendChild(p); }
      tags.replaceChildren();
      const t = [];
      if (/Time of day/.test(w.options_label || '')) t.push('Sky follows the clock');
      if (w.weather) t.push('Weather aware');
      if (w.id === 'christmas') t.push('Snow on its own layer');
      if (w.id === 'the-canopy') t.push('Gradient backdrop');
      t.push(w.group === 'Planets' ? 'Planet' : 'Scene');
      t.forEach(x => { const li = document.createElement('li'); li.textContent = x; tags.appendChild(li); });
    }
    img.addEventListener('error', () => { img.hidden = true; miss.hidden = false; });
    tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.id)));
    $('.tabs').addEventListener('keydown', e => {
      const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
      let n = -1;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1;
      if (n >= 0) { e.preventDefault(); show(tabs[n].dataset.id, true); }
    });
    show(tabs[0].dataset.id);
    // lets the demo's "12 more" button open the gallery on a wallpaper
    window.addEventListener('asciiworld:show', e => show(e.detail));
  }

  // copy buttons
  $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    const src = document.getElementById(btn.dataset.copy);
    try { await navigator.clipboard.writeText(src.textContent); btn.textContent = 'Copied'; }
    catch { btn.textContent = 'Press Ctrl/Cmd+C'; const r = document.createRange(); r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
  }));

  // reveal on scroll
  const items = $$('.section .wrap > *, .feature, .card');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
    items.forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }
})();
