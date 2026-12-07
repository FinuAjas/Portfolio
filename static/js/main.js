/*
 * Site behaviour. Every interactive part is a small explicit state machine:
 *   service filter  grid[data-filter]       all | business | commerce | apps | ai
 *   mobile menu     .nav-toggle[aria-expanded]  false | true   (mirrored on #nav-links[data-state])
 *   contact form    form[data-state]        idle | invalid | sending | sent | failed
 *   hero cycle      CSS only — see "Hero cycle" in main.css (--cycle / --step / --d)
 * Read or set state through the attributes above; each has one setter below.
 */
(function () {
  'use strict';

  /* ---------- Services ---------- */
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .8h9.7a1 1 0 0 0 1-.8L21 7H6"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    cloud: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    barcode: '<path d="M4 5v14M8 5v14M11 5v14M15 5v14M18 5v14M21 5v14"/>',
    id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M14 10h4M14 14h4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    flow: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6 8l5 8.5M18 8l-5 8.5"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>'
  };

  var CATS = { business: 'Business software', commerce: 'Commerce', apps: 'Apps & web', ai: 'AI & automation' };

  var SERVICES = [
    ['ERP Software', 'Inventory, purchasing, billing, HR and accounting in one system built around how your business works.', 'business', 'grid', true],
    ['CRM Software', 'Leads, pipelines, follow-ups and customer history, with reports your sales team will actually use.', 'business', 'users', true],
    ['E-commerce Stores', 'Catalog, cart, checkout, payment gateways and order management, built to scale.', 'commerce', 'cart', true],
    ['Multi-vendor Marketplaces', 'Vendor onboarding, commissions, payouts and separate seller dashboards.', 'commerce', 'store', false],
    ['Mobile Applications', 'Android and iOS apps connected to your web platform through a secure API.', 'apps', 'phone', true],
    ['SaaS Platforms', 'Subscription products with multi-tenant accounts, billing and admin panels.', 'apps', 'cloud', true],
    ['Portfolio & Business Websites', 'Fast, SEO-friendly sites for personal brands, startups and local businesses.', 'apps', 'globe', false],
    ['POS & Inventory Systems', 'Point of sale, barcode billing and stock tracking across branches.', 'business', 'barcode', false],
    ['HRMS & Payroll', 'Attendance, leave, payroll and employee self-service portals.', 'business', 'id', false],
    ['Booking & Appointment Systems', 'Clinics, salons, hotels and rentals: slots, reminders and online payments.', 'commerce', 'calendar', false],
    ['AI Chatbots & Integrations', 'LLM-powered assistants, document Q&A and smart search inside your product.', 'ai', 'spark', true],
    ['Workflow Automation', 'Connect tools, automate reports, emails and approvals to save hours each week.', 'ai', 'flow', false],
    ['REST APIs & Integrations', 'Secure APIs and third-party links: payments, shipping, WhatsApp, SMS.', 'apps', 'plug', false],
    ['Dashboards & Analytics', 'Live KPIs and reports pulled from your data, built for decision makers.', 'business', 'chart', false],
    ['Cloud Deployment & DevOps', 'AWS / VPS setup, Docker, CI/CD, SSL, backups and monitoring.', 'apps', 'server', false],
    ['Maintenance & Support', 'Bug fixes, upgrades, performance tuning and security patches on a monthly plan.', 'apps', 'wrench', false]
  ];

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }

  var grid = document.getElementById('services-grid');
  if (grid) {
    grid.innerHTML = SERVICES.map(function (s) {
      return '<article class="service" data-cat="' + s[2] + '">' +
        '<div class="service-top"><span class="icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[s[3]] + '</svg></span>' +
        (s[4] ? '<span class="hot">In demand</span>' : '') + '</div>' +
        '<h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p>' +
        '<div class="cat">' + esc(CATS[s[2]]) + '</div></article>';
    }).join('');
  }

  /* ---------- Service filter: all | business | commerce | apps | ai ----------
   * State lives in one place (`grid.dataset.filter`); setFilter() renders the
   * buttons (aria-pressed), the cards (hidden), the live count and the URL
   * (?service=ai) so a filtered view can be shared or opened directly. */
  var FILTERS = ['all'].concat(Object.keys(CATS));
  var filters = document.querySelectorAll('.filter');
  var status = document.getElementById('services-status');

  function setFilter(f, opts) {
    if (!grid || FILTERS.indexOf(f) === -1) f = 'all';
    grid.dataset.filter = f;
    var shown = 0;
    grid.querySelectorAll('.service').forEach(function (card) {
      card.hidden = f !== 'all' && card.getAttribute('data-cat') !== f;
      if (!card.hidden) shown++;
    });
    filters.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === f));
    });
    if (status) status.textContent = 'Showing ' + shown + ' ' + (f === 'all' ? '' : CATS[f] + ' ') + 'services';
    if (opts && opts.updateUrl && window.history && history.replaceState) {
      var url = new URL(location.href);
      if (f === 'all') url.searchParams.delete('service'); else url.searchParams.set('service', f);
      history.replaceState(null, '', url);
    }
  }

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setFilter(btn.getAttribute('data-filter'), { updateUrl: true });
    });
  });
  if (grid) setFilter(new URLSearchParams(location.search).get('service') || 'all');

  /* ---------- Mobile menu: closed | open ----------
   * The toggle's aria-expanded is the single source of truth; CSS shows the
   * menu from it. Escape and resizing to desktop both close it. */
  var toggle = document.querySelector('.nav-toggle');
  var links = document.getElementById('nav-links');

  function setMenu(open, opts) {
    if (!toggle || !links) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    links.dataset.state = open ? 'open' : 'closed';
    if (!open && opts && opts.returnFocus) toggle.focus();
  }
  function menuIsOpen() {
    return !!toggle && toggle.getAttribute('aria-expanded') === 'true';
  }

  if (toggle && links) {
    toggle.addEventListener('click', function () { setMenu(!menuIsOpen()); });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuIsOpen()) setMenu(false, { returnFocus: true });
    });
    var desktop = window.matchMedia('(min-width: 861px)');
    var onBreakpoint = function (e) { if (e.matches) setMenu(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onBreakpoint);
  }

  /* ---------- Contact form: idle → sending → sent | failed; idle ⇄ invalid ----------
   * setFormState() is the only place that touches the button, message,
   * aria-busy and aria-invalid. `form.dataset.state` mirrors the state. */
  var form = document.getElementById('contact-form');
  var msg = document.getElementById('form-msg');
  var FORM_TEXT = {
    idle: '',
    sending: '',
    sent: "Thanks, I'll get back to you within 24 hours!",
    failed: 'Oops! Something went wrong. Please try again or email me directly.',
    unavailable: 'Could not send right now. Please email finuajas@gmail.com directly.'
  };

  function validate(name, email, message) {
    if (name.length < 3) return { field: 'name', text: 'Please enter your name (at least 3 letters).' };
    if (!/^[a-zA-Z\s.'-]+$/.test(name)) return { field: 'name', text: 'Name should contain only letters.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { field: 'email', text: 'Please enter a valid email address.' };
    if (message.length < 5) return { field: 'message', text: 'Please tell me a little about your project.' };
    return null;
  }

  function setFormState(state, detail) {
    var btn = form.querySelector('button[type="submit"]');
    form.dataset.state = state;
    form.setAttribute('aria-busy', String(state === 'sending'));
    btn.disabled = state === 'sending';
    btn.textContent = state === 'sending' ? 'Sending…' : 'Send message';
    ['name', 'email', 'message'].forEach(function (f) {
      var bad = state === 'invalid' && detail && detail.field === f;
      if (bad) form.elements[f].setAttribute('aria-invalid', 'true'); else form.elements[f].removeAttribute('aria-invalid');
    });
    msg.textContent = state === 'invalid' ? detail.text : (detail && detail.text) || FORM_TEXT[state] || '';
    if (state === 'invalid') form.elements[detail.field].focus();
  }

  if (form) {
    form.addEventListener('input', function () {
      var s = form.dataset.state;
      if (s === 'invalid' || s === 'sent' || s === 'failed') setFormState('idle');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.dataset.state === 'sending') return;

      var name = form.elements.name.value.trim().replace(/\s{2,}/g, ' ');
      var email = form.elements.email.value.trim();
      var subject = form.elements.subject.value;
      var message = form.elements.message.value.trim();

      var err = validate(name, email, message);
      if (err) return setFormState('invalid', err);
      if (typeof emailjs === 'undefined') return setFormState('failed', { text: FORM_TEXT.unavailable });

      setFormState('sending');
      emailjs.send('portfolio', 'template_8g9pxo9', {
        from_name: name,
        from_email: email,
        subject: subject,
        message: message
      }).then(function () {
        form.reset();
        setFormState('sent');
      }, function () {
        setFormState('failed');
      });
    });
  }
})();
