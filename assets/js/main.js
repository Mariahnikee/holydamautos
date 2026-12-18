// Hollydam Autos — progressive enhancement only. Every page works without JS.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
  const WA = document.documentElement.dataset.wa;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Mobile nav ────────────────────────────────────────────
  const btn = $('.menu-btn'), nav = $('#nav');
  if (btn && nav) {
    $$('li', nav).forEach((li, i) => li.style.setProperty('--i', i));
    const set = open => {
      if (open) nav.style.setProperty('--nav-top', Math.round($('.header').getBoundingClientRect().bottom) + 'px');
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('nav-open', open);
    };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
    matchMedia('(min-width: 1001px)').addEventListener('change', e => e.matches && set(false));
  }

  // ── Header shadow + floating WhatsApp after the first screen ──
  const header = $('.header'), float = $('.wa-float');
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    header?.classList.toggle('scrolled', y > 8);
    float?.classList.toggle('show', y > innerHeight * 0.6);
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ── Scroll reveals (staggered through --i set at build time) ──
  const revealables = $$('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) revealables.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealables.forEach(el => io.observe(el));
  }

  // ── GA4 conversion events (only when gtag is loaded) ─────
  const track = (name, params = {}) => { if (typeof window.gtag === 'function') gtag('event', name, { page_path: location.pathname, ...params }); };
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    const h = a.getAttribute('href') || '';
    let ev = null;
    if (h.includes('wa.me')) ev = 'whatsapp_click';
    else if (h.startsWith('tel:')) ev = 'call_click';
    else if (h.startsWith('mailto:')) ev = 'email_click';
    else if (a.dataset.track === 'directions') ev = 'directions_click';
    if (ev) track(ev, { car_id: a.dataset.car || undefined, link_location: a.dataset.loc || undefined });
  });

  // ── Inventory filters (state mirrored in the URL so views can be shared) ──
  const grid = $('#inventory');
  if (grid) {
    const cards = $$('.car-card', grid);
    const order = [...cards];
    const F = { make: $('#f-make'), model: $('#f-model'), body: $('#f-body'), cond: $('#f-cond'), trans: $('#f-trans'), min: $('#f-min'), max: $('#f-max'), sort: $('#f-sort') };
    const count = $('#results-count'), empty = $('#empty'), clear = $('#f-clear');
    const allModels = $$('option', F.model).slice(1).map(o => ({ value: o.value, make: o.dataset.make }));
    const q = new URLSearchParams(location.search);

    const fillModels = () => {
      const keep = F.model.value;
      F.model.length = 1;
      allModels.filter(m => !F.make.value || m.make === F.make.value).forEach(m => {
        const o = new Option(m.value, m.value); o.dataset.make = m.make; F.model.add(o);
      });
      F.model.value = [...F.model.options].some(o => o.value === keep) ? keep : '';
    };

    for (const k in F) if (q.get(k) && F[k]) F[k].value = q.get(k);
    fillModels();
    if (q.get('model')) F.model.value = q.get('model');

    const apply = (push = true) => {
      const min = +F.min.value || 0, max = +F.max.value || Infinity;
      let shown = 0;
      cards.forEach(c => {
        const d = c.dataset, price = +d.price || 0;
        const priced = min === 0 && max === Infinity ? true : price > 0 && price >= min && price <= max;
        const ok = (!F.make.value || d.make === F.make.value) && (!F.model.value || d.model === F.model.value) &&
          (!F.body.value || d.body === F.body.value) && (!F.cond.value || d.cond === F.cond.value) &&
          (!F.trans.value || d.trans === F.trans.value) && priced;
        c.hidden = !ok; if (ok) shown++;
      });
      const by = F.sort.value;
      const sorted = by ? [...cards].sort((a, b) => {
        const pa = +a.dataset.price, pb = +b.dataset.price;
        if (by === 'price-asc') return (pa || 9e15) - (pb || 9e15);
        if (by === 'price-desc') return (pb || 0) - (pa || 0);
        if (by === 'year-desc') return b.dataset.year - a.dataset.year;
        if (by === 'km-asc') return (+a.dataset.km || 9e15) - (+b.dataset.km || 9e15);
        return 0;
      }) : order;
      sorted.forEach(c => grid.appendChild(c));
      count.textContent = `${shown} car${shown === 1 ? '' : 's'} available`;
      empty.hidden = shown > 0;
      const active = Object.entries(F).filter(([k, el]) => k !== 'sort' && el.value).length;
      if (clear) clear.hidden = !active && !by;
      const sum = $('#filters-summary-n'); if (sum) sum.textContent = active ? `(${active} active)` : '';
      if (push) {
        const p = new URLSearchParams();
        for (const k in F) if (F[k].value) p.set(k, F[k].value);
        history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
      }
    };
    F.make.addEventListener('change', fillModels);
    Object.values(F).forEach(el => el.addEventListener('change', () => apply()));
    clear?.addEventListener('click', () => { Object.values(F).forEach(el => (el.value = '')); fillModels(); apply(); });
    apply(false);
    // Collapse filters on phones unless the visitor arrived with filters applied.
    const anyActive = Object.entries(F).some(([k, el]) => k !== 'sort' && el.value);
    if (matchMedia('(max-width: 640px)').matches && !anyActive) $('#filters')?.removeAttribute('open');
  }

  // ── Car gallery ──────────────────────────────────────────
  const main = $('#gallery-main');
  if (main) {
    const thumbs = $$('.thumbs button');
    thumbs.forEach(t => t.addEventListener('click', () => {
      const img = main.querySelector('img');
      const src = $('source', main);
      if (src) src.srcset = t.dataset.webp || '';
      img.srcset = t.dataset.srcset || '';
      img.src = t.dataset.src;
      img.alt = t.dataset.alt;
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      thumbs.forEach(o => o.setAttribute('aria-current', o === t));
    }));
  }

  // ── Loan calculator (reducing-balance amortisation) ──────
  const calc = $('#loan-calc');
  if (calc) {
    const price = $('#c-price'), down = $('#c-down'), tenor = $('#c-tenor'), rate = $('#c-rate');
    const q = new URLSearchParams(location.search);
    if (+q.get('price')) price.value = q.get('price');
    if (q.get('car')) {
      const n = $('#calc-car'); if (n) { n.textContent = `Estimating for: ${q.get('car')}`; n.hidden = false; }
      const fld = $('#a-car'); if (fld) fld.value = q.get('car');
    }
    const run = () => {
      const P = +price.value || 0, d = +down.value / 100, n = +tenor.value, r = +rate.value / 100 / 12;
      const loan = P * (1 - d);
      const m = r ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n;
      $('#o-down').textContent = down.value + '%';
      $('#o-tenor').textContent = n + ' months';
      $('#o-rate').textContent = rate.value + '%';
      $('#r-monthly').textContent = P ? naira(m) : '—';
      $('#r-equity').textContent = naira(P * d);
      $('#r-loan').textContent = naira(loan);
      $('#r-total').textContent = naira(m * n + P * d);
    };
    [price, down, tenor, rate].forEach(el => el.addEventListener('input', run));
    run();
  }

  // ── Forms → prefilled WhatsApp message (no backend, nothing stored) ──
  $$('form[data-wa]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const lines = [form.dataset.wa, ''];
    $$('[name]', form).forEach(el => {
      if (!el.value) return;
      const label = (form.querySelector(`label[for="${el.id}"]`)?.textContent || el.name).replace(/\s*\*$/, '').trim();
      lines.push(`${label}: ${el.value}`);
    });
    track('generate_lead', { form: form.id });
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  }));
})();
