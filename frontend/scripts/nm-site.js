/* Nevermind Slides v2 · responsive entrance subset of nm-deck.js. Original license:
MIT License

Copyright (c) 2026 Turki

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

Third-Party Font & Engine Notices:
1. Open-Source Fonts (`IBMPlexSansArabic`, `ReadexPro`, `ZainRounded`, `Alkhalil-Kufi`):
   Licensed under the SIL Open Font License 1.1 (https://openfontlicense.org).
2. Display & Editorial Fonts (`KOMission`, `Qahwa Arabic`, `Setabr Display`; Thmanyah and ZIAN are no
   longer bundled because their licenses forbid redistribution, see THIRD_PARTY_NOTICES.md):
   Included for local desktop/browser presentation rendering; all rights and trademarks belong
   to their respective type foundries and rights holders.
3. Bundled Engines (`resources/engine/anatomy` and `resources/engine/frontend-slides`):
   Included as self-contained skill modules for isometric SVG synthesis and 1920x1080 slide staging.
*/
(() => {'use strict';
  const NM = {}; let rtl = true;
  function springCurve(zeta, n) {
    n = n || 60;
    var pts = [];
    var w = zeta < 1 ? 6.9 / zeta : 9.2;
    var wd = zeta < 1 ? w * Math.sqrt(1 - zeta * zeta) : 0;
    for (var i = 0; i <= n; i++) {
      var t = i / n, x;
      if (zeta < 1) x = 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
      else x = 1 - Math.exp(-w * t) * (1 + w * t);
      pts.push(i === n ? 1 : Math.round(x * 10000) / 10000);
    }
    return 'linear(' + pts.join(', ') + ')';
  }
  NM.ease = {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    emphasized: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    enter: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    exit: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
    move: 'cubic-bezier(0.65, 0, 0.15, 1)',
    camera: 'cubic-bezier(0.55, 0, 0.1, 1)',
    spring: springCurve(0.82),
    springSoft: springCurve(1),
    springBouncy: springCurve(0.55)
  };
  NM.dur = { fast: 200, base: 400, slow: 700, morph: 900, camera: 1150 };
  NM.springCurve = springCurve;

  function travelSign(dir) { return (dir < 0 ? -1 : 1) * (rtl ? 1 : -1); }
  function baseOpacity(e) { var o = parseFloat(getComputedStyle(e).opacity); return isFinite(o) ? o : 1; }
  function moveKF(e, from) {
    // offsets through the individual `translate` property so authored transforms survive
    var cs = getComputedStyle(e);
    var ok = cs.translate === 'none' || cs.translate === '0px';
    return ok ? from : null;
  }
  var ENTRANCES = {
    rise: function (e, o) {
      var op = baseOpacity(e), t = moveKF(e, '0px 30px');
      return [[t ? { opacity: 0, translate: t } : { opacity: 0 }, t ? { opacity: op, translate: '0px 0px' } : { opacity: op }], 760, NM.ease.enter];
    },
    fade: function (e) { var op = baseOpacity(e); return [[{ opacity: 0 }, { opacity: op }], 640, NM.ease.standard]; },
    clip: function (e) {
      var from = rtl ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
      return [[{ clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)' }], 820, NM.ease.move];
    },
    scale: function (e) {
      var op = baseOpacity(e), cs = getComputedStyle(e);
      if (cs.scale !== 'none') return [[{ opacity: 0 }, { opacity: op }], 600, NM.ease.standard];
      return [[{ opacity: 0, scale: '0.88' }, { opacity: op, offset: 0.35 }, { opacity: op, scale: '1' }], 820, NM.ease.spring];
    },
    blur: function (e) {
      var op = baseOpacity(e);
      return [[{ opacity: 0, filter: 'blur(16px)' }, { opacity: op, filter: 'blur(0px)' }], 820, NM.ease.standard];
    },
    slide: function (e, o) {
      var op = baseOpacity(e), t = moveKF(e), sx = travelSign(o.dir);
      if (!t && t !== undefined) return [[{ opacity: 0 }, { opacity: op }], 600, NM.ease.standard];
      return [[{ opacity: 0, translate: (-sx * 72) + 'px 0px' }, { opacity: op, translate: '0px 0px' }], 780, NM.ease.enter];
    }
  };
  // Site adapter: render the runtime's declared entrances on ordinary responsive
  // elements. Navigation, scrolling, form focus and dialog ownership stay native.
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const disabled = new URLSearchParams(location.search).get('nm-speed') === '0';
  const pending = new Map();
  const running = new Map();
  let frame = 0;
  function flush() {
    frame = 0;
    const arrivals = [...pending];
    pending.clear();
    if (media.matches || disabled || document.hidden) return;
    const visible = arrivals.filter(([node]) => node.isConnected && node.getClientRects().length);
    for (const [node, kind] of visible) {
      if (!node.animate || visible.some(([other]) => other !== node && other.contains(node))) continue;
      running.get(node)?.cancel();
      rtl = getComputedStyle(node).direction === 'rtl';
      const [frames, duration, easing] = ENTRANCES[kind](node, {dir: node.dataset.motionDir === '-1' ? -1 : 1});
      const animation = node.animate(frames, {
        duration: Math.round(duration * 0.41),
        easing: CSS.supports('animation-timing-function', easing) ? easing : NM.ease.enter
      });
      running.set(node, animation);
      const remove = () => { if (running.get(node) === animation) running.delete(node); };
      animation.finished.then(remove, remove);
    }
  }
  function queue(node, kind = node.dataset.entrance) {
    if (!Object.hasOwn(ENTRANCES, kind) || media.matches || disabled) return;
    pending.set(node, kind);
    if (!frame) frame = requestAnimationFrame(flush);
  }
  // Only declared view changes trigger motion. Text edits, clocks, live roster
  // polling, translations and map frames do not restart a transition.
  const observer = new MutationObserver(records => {
    for (const {target} of records) {
      if (target.matches('[data-entrance]') && !target.hidden) queue(target);
    }
  });
  function start() {
    observer.observe(document.body, {subtree:true, attributes:true,
      attributeFilter:['hidden','open','data-motion-cue']});
    document.querySelectorAll('[data-entrance][data-arrival]').forEach(node => queue(node));
    document.addEventListener('toggle', event => {
      const details = event.target;
      if (!details.matches('details[open]')) return;
      const content = details.querySelector(':scope > :not(summary)');
      if (content) queue(content, 'fade');
    }, true);
    media.addEventListener('change', () => {
      if (!media.matches) return;
      pending.clear();
      for (const animation of running.values()) animation.cancel();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
