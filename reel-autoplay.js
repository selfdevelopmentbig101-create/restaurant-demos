(() => {
  'use strict';
  const script = document.currentScript;
  const clips = new Set((script?.dataset.clips || '').split(',').filter(Boolean));
  const sectionSelector = '#reels';
  const player = document.createElement('video');
  player.dataset.centerReelPlayer = '1';
  player.muted = true; player.defaultMuted = true; player.playsInline = true;
  player.loop = true; player.preload = 'auto'; player.setAttribute('muted', '');
  player.setAttribute('playsinline', ''); player.setAttribute('aria-hidden', 'true');
  Object.assign(player.style, {position:'absolute',inset:'0',width:'100%',height:'100%',
    objectFit:'cover',objectPosition:'top',pointerEvents:'none',opacity:'0',transition:'opacity 150ms ease'});
  let active = null, source = '', failed = new Set(), pending = false;
  let playing = false;
  const show = () => { if (active && !player.paused) { playing = true; player.style.opacity = '1'; } };
  player.addEventListener('playing', show);
  player.addEventListener('pause', () => { playing = false; player.style.opacity = '0'; });
  player.addEventListener('error', () => { if (source) failed.add(source); deactivate(); });
  function deactivate() {
    active = null; playing = false; player.style.opacity = '0';
    player.pause(); player.remove();
  }
  function play() {
    if (pending || !active || !player.paused || failed.has(source)) return;
    pending = true; player.muted = true;
    const result = player.play();
    if (result?.then) result.then(show).catch(() => {}).finally(() => { pending = false; });
    else pending = false;
  }
  function sync() {
    const section = document.querySelector(sectionSelector);
    if (!section || document.hidden || document.querySelector('[data-reel-modal], [role="dialog"][aria-modal="true"]')
      || matchMedia('(prefers-reduced-motion: reduce)').matches) { deactivate(); return; }
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, cx = vw / 2;
    let best = null, distance = Infinity;
    for (const card of section.querySelectorAll('[data-reel-key][data-reel-shortcode]')) {
      const r = card.getBoundingClientRect();
      const visibleH = Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top));
      if (visibleH < Math.min(140, r.height * .45) || cx < r.left || cx > r.right) continue;
      const d = Math.abs((r.left + r.right) / 2 - cx);
      if (d < distance) { best = card; distance = d; }
    }
    const code = best?.dataset.reelShortcode;
    if (!code || !clips.has(code)) { deactivate(); return; }
    const img = best.querySelector('img');
    if (!img || !img.parentElement) { deactivate(); return; }
    const url = new URL('media/reels/' + encodeURIComponent(code) + '.mp4', document.baseURI).href;
    if (failed.has(url)) { deactivate(); return; }
    if (url !== source) {
      player.pause(); playing = false; player.style.opacity = '0';
      source = url; player.src = url; player.poster = img.currentSrc || img.src;
      player.load();
    }
    if (active !== best || !player.isConnected) {
      active = best; img.insertAdjacentElement('afterend', player);
    }
    if (playing) player.style.opacity = '1';
    play();
  }
  let timer = setInterval(sync, 90);
  document.addEventListener('visibilitychange', () => { if (document.hidden) deactivate(); else sync(); });
  window.addEventListener('pagehide', () => { clearInterval(timer); deactivate(); });
  window.addEventListener('pageshow', e => { if (e.persisted) {clearInterval(timer); timer = setInterval(sync, 90); sync();} });
  window.addEventListener('resize', sync, {passive:true});
  sync();
})();
