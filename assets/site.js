(() => {
  'use strict';

  const PRESETS = {
    recruiting: [['Candidates', 24], ['Clients', 26], ['Placements', 19], ['Pipeline', 20], ['Email', 15], ['ATS', 12], ['Calls', 11]],
    legal: [['Matters', 23], ['Precedents', 21], ['Clients', 24], ['Documents', 16], ['Email', 14], ['Research', 12], ['Calendar', 14]],
    property: [['Tenants', 24], ['Owners', 20], ['Buildings', 18], ['Vendors', 16], ['Maintenance', 12], ['Email', 15], ['SOPs', 12]],
    insurance: [['Policies', 21], ['Clients', 23], ['Carriers', 18], ['Renewals', 15], ['Claims', 17], ['Email', 11], ['Knowledge', 12]]
  };
  const NAMES = { recruiting: 'Recruiting', legal: 'Law & Accounting', property: 'Property Mgmt', insurance: 'Insurance' };

  // ROI calculator: same formula as the original page script.
  function calc(people, hrs, rate, pct) {
    const monthly = people * hrs * 4.33 * rate;
    const recover = monthly * (pct / 100) * 0.8;
    const freed = Math.round(people * hrs * 4.33 * (pct / 100) * 0.8);
    const weekly = recover / 4.33;
    let payback;
    if (weekly < 35) payback = '6+ months';
    else {
      const wk = Math.ceil(4000 / weekly);
      payback = wk <= 1 ? 'about a week' : (wk > 26 ? '6+ months' : 'about ' + wk + ' weeks');
    }
    const fmt = (n) => '$' + Math.round(n).toLocaleString('en-CA');
    return { monthly: fmt(monthly), recover: fmt(recover), freed: freed.toLocaleString('en-CA'), payback };
  }

  function selfCheck() {
    // Default sliders 4 people, 10 hrs, $45/hr, 60%: monthly 7794, recover 3741.12,
    // freed 83.136 -> 83, weekly 864 -> ceil(4000/864) = 5 weeks.
    const r = calc(4, 10, 45, 60);
    console.assert(r.monthly === '$7,794', 'monthly', r.monthly);
    console.assert(r.recover === '$3,741', 'recover', r.recover);
    console.assert(r.freed === '83', 'freed', r.freed);
    console.assert(r.payback === 'about 5 weeks', 'payback', r.payback);
    console.log('selfCheck done');
  }

  const $ = (id) => document.getElementById(id);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero figure and industry tabs
  const fig = $('fig-panel');
  const tabs = document.querySelector('.tabs');
  if (fig && tabs) {
    const svg = fig.querySelector('svg');
    const labels = fig.querySelectorAll('.srcs .l');
    const counts = fig.querySelectorAll('.srcs .n');
    const buttons = Array.from(tabs.querySelectorAll('.tab'));
    const curves = fig.querySelectorAll('.curve');
    curves.forEach((p, i) => { p.style.animationDelay = i * 40 + 'ms'; });
    tabs.hidden = false;

    const play = () => {
      if (reduce) return;
      fig.classList.remove('is-drawing');
      void fig.getBoundingClientRect();
      fig.classList.add('is-drawing');
    };

    const select = (btn, focus) => {
      const key = btn.dataset.work;
      buttons.forEach((b) => {
        const on = b === btn;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
      });
      PRESETS[key].forEach(([l, n], i) => { labels[i].textContent = l; counts[i].textContent = n; });
      $('fig-ind').textContent = NAMES[key];
      fig.setAttribute('aria-labelledby', btn.id);
      svg.setAttribute('aria-label',
        'Seven ' + NAMES[key] + ' sources (' + PRESETS[key].map(([l, n]) => l + ' ' + n).join(', ') +
        ') connect into one second brain, which feeds four outputs: Recall, Draft, Watch and Act. Act needs human approval.');
      if (focus) btn.focus();
      play();
    };

    buttons.forEach((b) => b.addEventListener('click', () => select(b)));
    tabs.addEventListener('keydown', (e) => {
      const i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      let j = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % buttons.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + buttons.length) % buttons.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = buttons.length - 1;
      if (j === null) return;
      e.preventDefault();
      select(buttons[j], true);
    });
    play();
  }

  const menu = document.querySelector('.nav-mob');
  if (menu) menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });

  // ROI calculator
  const sliders = ['roiPeople', 'roiHrs', 'roiRate', 'roiPct'].map($);
  if (sliders.every(Boolean)) {
    const update = () => {
      const [people, hrs, rate, pct] = sliders.map((s) => +s.value);
      $('roiPeopleV').textContent = people;
      $('roiHrsV').textContent = hrs + ' hrs';
      $('roiRateV').textContent = '$' + rate + '/hr';
      $('roiPctV').textContent = pct + '%';
      sliders.forEach((s) => s.setAttribute('aria-valuetext', $(s.id + 'V').textContent));
      const r = calc(people, hrs, rate, pct);
      $('roiMonthly').textContent = r.monthly;
      $('roiRecover').textContent = r.recover;
      $('roiFreed').textContent = r.freed;
      $('roiPayback').textContent = r.payback;
    };
    sliders.forEach((s) => s.addEventListener('input', update));
    update(); // sliders can be restored by the browser on back/reload
  }

  if (location.search.includes('selfcheck')) selfCheck();
})();
