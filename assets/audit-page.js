(() => {
  'use strict';

  // Ported from the original audit.html logic (questions, scoring, recommendations, wording).
  const QUESTIONS = [
    { title: 'What type of business do you run?',
      options: ['Recruiting or staffing', 'Law or accounting firm', 'Property management', 'Insurance brokerage', 'Other'] },
    { title: 'How many hours a week does your team spend on repetitive manual tasks?',
      options: ['Under 5 hours', '5 to 15 hours', '15 to 30 hours', '30+ hours'] },
    { title: 'Which area hurts most right now?',
      options: ['Sales and lead follow-up', 'Content and marketing', 'Customer support', 'Operations and admin', 'Reporting and analytics'] },
    { title: 'Have you tried automation tools before?',
      options: ['Never, starting from scratch', 'Basic tools (Zapier, IFTTT)', 'Some AI tools (ChatGPT, etc.)', 'Advanced stack already in place'] },
    { title: 'What is your biggest blocker?',
      options: ['No time to set it up', 'Not sure where to start', 'Not sure it is worth the cost', 'Not sure AI can handle our workflows'] }
  ];

  const AREA_RECS = [
    { title: 'Lead enrichment and outreach pipeline', why: 'New leads get researched, enriched and followed up within minutes of arriving, before a rep touches them.' },
    { title: 'AI content engine', why: 'Research, drafting and scheduling in your brand voice, running on autopilot across channels.' },
    { title: 'Support triage with human handoff', why: 'Routine tickets answered instantly; your team only sees the cases that need judgment, with context attached.' },
    { title: 'Operations agent for recurring admin', why: 'An always-on agent that files, schedules, emails and runs your recurring routines, with you approving what it does.' },
    { title: 'Scheduled research and reporting', why: 'The recurring report assembles itself: fresh data, changes flagged, delivered ready to read.' }
  ];

  const TYPE_RECS = [
    { title: 'Candidate and client recall', why: 'Ask the desk anything and get every touchpoint for a candidate or client, with receipts, in seconds.' },
    { title: 'Precedent recall from your files', why: 'Ask for the closest past matter and get it, with citations to your own files.' },
    { title: 'Tenant question answering', why: 'Routine tenant questions answered from your leases and SOPs, with a human approving before anything sends.' },
    { title: 'Renewal package drafting', why: 'Renewal packages drafted from client history, covering prior terms, claims and comparisons.' },
    { title: 'Highest-volume workflow build', why: 'We map your single most repetitive task and automate that one first.' }
  ];

  function computeScore(a) {
    const hours = [8, 16, 24, 32][a[1] || 0];
    const exp = [6, 10, 14, 16][a[3] || 0];
    const blocker = [8, 10, 6, 6][a[4] || 0];
    return Math.min(97, 30 + hours + exp + blocker + 11);
  }

  function rating(score) {
    if (score >= 85) {
      return { label: 'Prime candidate', note: 'You have serious recoverable hours. A focused build pays back fast, and a pilot brain compounds it.' };
    }
    if (score >= 70) {
      return { label: 'Strong upside', note: 'There is a clear first automation with real payback here. Start with the top opportunity below.' };
    }
    return { label: 'Start focused', note: 'Start with one small, high-friction workflow. Prove the payback, then expand from there.' };
  }

  function computeRecs(a) {
    const first = AREA_RECS[a[2] || 0];
    let second = TYPE_RECS[a[0] || 0];
    if (second.title === first.title) second = TYPE_RECS[4];
    const third = { title: 'Pilot second brain', why: 'Connect your top 3 sources and get ask-anything recall with sources.' };
    return [first, second, third].map((r, i) => ({ n: '0' + (i + 1), title: r.title, why: r.why }));
  }

  function selfCheck() {
    // Hand-computed from the original logic.
    // A: [0,2,0,1,1] -> 30 + 24 + 10 + 10 + 11 = 85, Prime candidate;
    //    recs: area[0] "Lead enrichment...", type[0] "Candidate and client recall", "Pilot second brain".
    const a = [0, 2, 0, 1, 1];
    console.assert(computeScore(a) === 85, 'A score', computeScore(a));
    console.assert(rating(85).label === 'Prime candidate', 'A label');
    const ra = computeRecs(a).map((r) => r.title);
    console.assert(ra[0] === 'Lead enrichment and outreach pipeline', 'A rec1', ra[0]);
    console.assert(ra[1] === 'Candidate and client recall', 'A rec2', ra[1]);
    console.assert(ra[2] === 'Pilot second brain', 'A rec3', ra[2]);
    console.assert(TYPE_RECS.length === QUESTIONS[0].options.length, 'TYPE_RECS length', TYPE_RECS.length);
    // B: [4,0,4,0,0] -> 30 + 8 + 6 + 8 + 11 = 63, Start focused;
    //    recs: area[4] "Scheduled research and reporting", type[4] "Highest-volume workflow build".
    const b = [4, 0, 4, 0, 0];
    console.assert(computeScore(b) === 63, 'B score', computeScore(b));
    console.assert(rating(63).label === 'Start focused', 'B label');
    const rb = computeRecs(b).map((r) => r.title);
    console.assert(rb[0] === 'Scheduled research and reporting', 'B rec1', rb[0]);
    console.assert(rb[1] === 'Highest-volume workflow build', 'B rec2', rb[1]);
    // C: [0,3,0,3,1] -> 30 + 32 + 16 + 10 + 11 = 99, capped at 97.
    console.assert(computeScore([0, 3, 0, 3, 1]) === 97, 'C cap', computeScore([0, 3, 0, 3, 1]));
    console.log('audit selfCheck done');
  }

  if (location.search.includes('selfcheck')) selfCheck();

  const $ = (id) => document.getElementById(id);
  const quiz = $('quiz');
  if (!quiz) return;
  quiz.hidden = false; // hidden in the markup so no-JS visitors see only the noscript note
  document.querySelector('.stepline').hidden = false;

  const stepText = $('stepText');
  const prog = $('prog');
  const qTitle = $('qTitle');
  const opts = $('opts');
  const err = $('err');
  const back = $('back');
  const next = $('next');
  const resTitle = $('resTitle');
  const results = $('results');
  const after = $('after');
  const lead = $('lead');
  const leadEmail = $('leadEmail');
  const leadBtn = $('leadBtn');
  const leadMsg = $('leadMsg');
  const mailLink = $('mailLink');

  let step = 0;
  let answers = [];

  const showError = (text) => { err.hidden = false; err.textContent = text; };
  const clearError = () => { err.hidden = true; err.textContent = ''; };

  function renderStep(focusTitle) {
    const q = QUESTIONS[step];
    stepText.textContent = 'STEP ' + (step + 1) + ' / 5';
    prog.value = step + 1;
    qTitle.textContent = q.title;
    opts.textContent = '';
    q.options.forEach((text, i) => {
      const label = document.createElement('label');
      label.className = 'opt';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'q' + step;
      input.value = i;
      input.checked = answers[step] === i;
      if (input.checked) label.classList.add('is-on');
      const k = document.createElement('span');
      k.className = 'k mono';
      k.textContent = String.fromCharCode(65 + i);
      const t = document.createElement('span');
      t.textContent = text;
      label.append(input, k, t);
      opts.append(label);
    });
    back.hidden = step === 0;
    next.textContent = step === 4 ? 'See my results' : 'Next';
    clearError();
    if (focusTitle) qTitle.focus();
  }

  opts.addEventListener('change', (e) => {
    const i = +e.target.value;
    // As in the original: answering a step drops any later answers.
    answers = answers.slice(0, step);
    answers[step] = i;
    opts.querySelectorAll('.opt').forEach((l) => l.classList.toggle('is-on', l.contains(e.target)));
    clearError();
  });

  back.addEventListener('click', () => {
    if (step > 0) { step -= 1; renderStep(true); }
  });

  quiz.addEventListener('submit', (e) => {
    e.preventDefault();
    if (answers[step] === undefined) {
      showError('Error: choose one option to continue.');
      return;
    }
    if (step < 4) { step += 1; renderStep(true); } else finish();
  });

  function row(th, tdHtml) {
    return '<tr><th scope="row" class="mono">' + th + '</th><td>' + tdHtml + '</td></tr>';
  }

  function finish() {
    const score = computeScore(answers);
    const rate = rating(score);
    const recs = computeRecs(answers);

    stepText.textContent = 'RESULTS';
    prog.value = 5;
    quiz.hidden = true;

    let html = '<table class="rt" aria-labelledby="resTitle"><tbody>' +
      row('Score', '<span class="score">' + score + '</span> <span class="mono">/ 100</span>') +
      row('Rating', '<strong>' + rate.label + '</strong>') +
      row('What it means', rate.note) +
      '</tbody><tbody><tr><th scope="rowgroup" colspan="2" class="mono accent sub">Your top 3 opportunities</th></tr>';
    recs.forEach((r) => {
      html += row('Opportunity ' + r.n, '<strong class="t">' + r.title + '</strong>' + r.why);
    });
    html += '</tbody></table>';
    results.innerHTML = html;
    resTitle.hidden = false;

    const lines = QUESTIONS.map((q, i) => q.title + '\n> ' + (q.options[answers[i]] || '-'));
    const body = 'My automation audit results (' + score + '/100, ' + rate.label + ')\n\n' + lines.join('\n\n') +
      '\n\nTop opportunities:\n' + recs.map((r) => r.n + ' ' + r.title).join('\n');
    mailLink.href = 'mailto:hello@a3lab.ca?subject=' + encodeURIComponent('Automation audit results') +
      '&body=' + encodeURIComponent(body);

    after.hidden = false;
    resTitle.focus();
  }

  $('restart').addEventListener('click', () => {
    step = 0;
    answers = [];
    results.textContent = '';
    resTitle.hidden = true;
    after.hidden = true;
    leadMsg.hidden = true;
    leadEmail.value = '';
    leadBtn.disabled = false;
    quiz.hidden = false;
    renderStep(true);
  });

  // Lead capture: only on explicit submit. Same Netlify urlencoded POST as the original.
  const encode = (data) => Object.keys(data).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(data[k])).join('&');

  lead.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!leadEmail.value.trim() || !leadEmail.checkValidity()) {
      leadMsg.hidden = false;
      leadMsg.textContent = 'Error: enter a valid email address.';
      leadEmail.focus();
      return;
    }
    leadBtn.disabled = true;
    leadMsg.hidden = false;
    leadMsg.textContent = 'Sending.';
    const recs = computeRecs(answers);
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: encode({
        'form-name': 'audit-results',
        email: leadEmail.value.trim(),
        score: String(computeScore(answers)),
        answers: JSON.stringify(answers),
        recommendation: recs[0].title,
        utm: window.location.search
      })
    }).then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      leadMsg.textContent = 'Sent. Check your inbox within a day.';
    }).catch(() => {
      leadBtn.disabled = false;
      leadMsg.innerHTML = 'Error: didn\'t go through. Email me instead: <a href="mailto:hello@a3lab.ca">hello@a3lab.ca</a>';
    });
  });

  renderStep(false);
})();
