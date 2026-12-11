// Scroll-linked 3D depth for page blocks, parallax layers in the hero, and pointer tilt on cards.
// Positions come from offsetTop (which ignores transforms), so moving elements never feed back into their own progress.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp01 = t => Math.min(1, Math.max(0, t));

function pageTop(el) {
  let top = 0;
  for (let node = el; node; node = node.offsetParent) top += node.offsetTop;
  return top;
}

export function mountDepth() {
  const root = document.documentElement;
  const blocks = [...document.querySelectorAll('[data-depth]')];
  const hero = document.querySelector('.light-studio');
  let tops = [];
  let frame = 0;

  const measure = () => { tops = blocks.map(pageTop); update(); };
  const update = () => {
    frame = 0;
    if (still.matches) {
      for (const el of blocks) el.style.removeProperty('--enter');
      hero.style.removeProperty('--leave');
      return;
    }
    const y = scrollY;
    const vh = innerHeight;
    blocks.forEach((el, i) => {
      el.style.setProperty('--enter', clamp01((y + vh - tops[i]) / (vh * .55)).toFixed(3));
    });
    hero.style.setProperty('--leave', clamp01(y / hero.offsetHeight).toFixed(3));
  };
  const request = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  still.addEventListener('change', measure);
  root.classList.add('depth');
  measure();

  for (const card of document.querySelectorAll('[data-tilt]')) {
    card.addEventListener('pointermove', event => {
      if (still.matches || event.pointerType !== 'mouse') return;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - .5;
      const y = (event.clientY - box.top) / box.height - .5;
      card.style.setProperty('--tx', x.toFixed(3));
      card.style.setProperty('--ty', y.toFixed(3));
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tx', '0');
      card.style.setProperty('--ty', '0');
    });
  }
}
