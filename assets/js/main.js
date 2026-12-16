// Hollydam Autos — progressive enhancement only. Site works without JS.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
  const WA = document.documentElement.dataset.wa;

  // Mobile nav
  const btn = $('.menu-btn'), nav = $('#nav');
  if (btn && nav) btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  // GA4 conversion events: WhatsApp, call, directions, email.
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || typeof window.gtag !== 'function') return;
    const h = a.getAttribute('href') || '';
    let ev = null;
    if (h.includes('wa.me')) ev = 'whatsapp_click';
    else if (h.startsWith('tel:')) ev = 'call_click';
    else if (h.startsWith('mailto:')) ev = 'email_click';
    else if (a.dataset.track === 'directions') ev = 'directions_click';
    if (ev) gtag('event', ev, { car_id: a.dataset.car || undefined, page_path: location.pathname });
  });

  // Inventory filters
  const grid = $('#inventory');
  if (grid) {
    const cards = $$('.car-card', grid);
    const f = { make: $('#f-make'), body: $('#f-body'), cond: $('#f-cond'), max: $('#f-max'), sort: $('#f-sort') };
    const count = $('#results-count'), empty = $('#empty');
    const params = new URLSearchParams(location.search);
    for (const k of ['make', 'body', 'cond', 'max', 'sort']) if (params.get(k) && f[k]) f[k].value = params.get(k);
    const apply = () => {
      const max = +f.max.value || Infinity;
      let shown = 0;
      cards.forEach(c => {
        const d = c.dataset, price = +d.price || 0;
        const ok = (!f.make.value || d.make === f.make.value) && (!f.body.value || d.body === f.body.value) &&
          (!f.cond.value || d.cond === f.cond.value) && (max === Infinity || (price && price <= max));
        c.hidden = !ok; if (ok) shown++;
      });
      const by = f.sort.value;
      const sorted = [...cards].sort((a, b) => {
        const pa = +a.dataset.price || 9e12, pb = +b.dataset.price || 9e12;
        if (by === 'price-asc') return pa - pb;
        if (by === 'price-desc') return (+b.dataset.price || 0) - (+a.dataset.price || 0);
        if (by === 'year-desc') return b.dataset.year - a.dataset.year;
        return 0;
      });
      if (by) sorted.forEach(c => grid.appendChild(c));
      count.textContent = `${shown} car${shown === 1 ? '' : 's'} available`;
      empty.style.display = shown ? 'none' : 'block';
    };
    Object.values(f).forEach(el => el && el.addEventListener('change', apply));
    apply();
  }

  // Loan calculator (reducing-balance amortisation)
  const calc = $('#loan-calc');
  if (calc) {
    const price = $('#c-price'), down = $('#c-down'), tenor = $('#c-tenor'), rate = $('#c-rate');
    const q = new URLSearchParams(location.search);
    if (+q.get('price')) price.value = q.get('price');
    if (q.get('car')) { const n = $('#calc-car'); if (n) { n.textContent = `Estimating for: ${q.get('car')}`; n.hidden = false; } const fld = $('#a-car'); if (fld) fld.value = q.get('car'); }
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

  // Forms → prefilled WhatsApp message (no backend, no data stored on our side).
  $$('form[data-wa]').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const lines = [form.dataset.wa, ''];
    $$('[name]', form).forEach(el => {
      if (!el.value) return;
      const label = (form.querySelector(`label[for="${el.id}"]`)?.textContent || el.name).replace(/\s*\*$/, '');
      lines.push(`${label}: ${el.value}`);
    });
    if (typeof window.gtag === 'function') gtag('event', 'generate_lead', { form: form.id });
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  }));
})();
