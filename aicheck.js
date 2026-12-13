// AI Chatbot Security Self-Check: runs fully in the browser. Nothing is sent anywhere.
// 14 questions mapped to the OWASP Top 10 for LLM Applications risk areas. Weighted score -> Low / Medium / High risk.
(function () {
  'use strict';
  const form = document.getElementById('ai-form');
  if (!form) return;
  const out = document.getElementById('ai-result');
  const bar = document.querySelector('.quiz-progress span');

  // [name, weight, risk area (OWASP wording), fix shown when the answer is not "yes", link, link text]
  const Q = [
    ['inject', 12, 'Prompt injection', 'Test the bot against prompt injection: messages and uploaded documents that try to override its instructions. Repeat after every prompt or model change.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'AI & LLM security testing'],
    ['approval', 11, 'Excessive agency', 'Put a human approval step in front of every action with real-world effect: refunds, payments, sending emails, changing orders or records.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'How we test AI agents'],
    ['leastpriv', 10, 'Least privilege (excessive agency)', 'Give the bot read access only to the data and APIs it needs. Remove admin keys and full-database access from its tools.', 'https://farsec.com.pk/ai-chatbot-development-pakistan/', 'Secure AI chatbot development'],
    ['pii', 9, 'Sensitive information disclosure', 'Keep CNIC, card, health and other personal data out of prompts and logs, or mask it before it reaches the model.', 'https://farsec.com.pk/data-protection-law-pakistan/', 'Data protection basics'],
    ['keys', 7, 'API keys and spending', 'Keep AI provider API keys on the server only, never in website or app code. Limit their scope, set spend limits and rotate them.', 'https://farsec.com.pk/ai-chatbot-development-pakistan/', 'Secure AI chatbot development'],
    ['rag', 7, 'Vector and embedding weaknesses', 'Carry document permissions into the AI search, so each user only gets answers from files they are allowed to open. Strip hidden text before indexing.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'RAG security testing'],
    ['output', 7, 'Improper output handling', 'Check the bot\'s answers before they are shown or used: no raw HTML or scripts, safe links only, and no promises about prices, refunds or policy that a human has not approved.', 'https://farsec.com.pk/web-application-penetration-testing-pakistan/', 'Web application testing'],
    ['sysprompt', 6, 'Secrets in the system prompt', 'Remove secrets from the system prompt: no passwords, keys, internal URLs or confidential rules. Assume users will see it.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'AI & LLM security testing'],
    ['jailbreak', 6, 'Prompt injection (jailbreaks)', 'Try to make the bot break its own rules with role-play, "ignore previous instructions" and similar tricks, and fix what gets through.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'AI red teaming'],
    ['ratelimit', 6, 'Unbounded consumption', 'Set rate limits and spending caps per user, per IP and per day, so abuse cannot run up your AI bill or take the bot down.', 'https://farsec.com.pk/ai-chatbot-development-pakistan/', 'Secure AI chatbot development'],
    ['logging', 5, 'Logging and monitoring', 'Log conversations and tool calls (with personal data masked), review them for abuse and set alerts for unusual activity.', 'https://farsec.com.pk/soc.html', 'Monitoring and SOC'],
    ['incident', 5, 'Incident response', 'Write a short plan to switch the bot off or limit it within minutes if it leaks data or misbehaves, and name who decides.', 'https://farsec.com.pk/under-attack.html', 'Emergency first steps'],
    ['lang', 5, 'Prompt injection in other languages', 'Test abuse in Urdu, Roman Urdu and Arabic too. Many filters only catch English.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'Multilingual AI testing'],
    ['handover', 4, 'Misinformation and human handover', 'Tell users clearly they are talking to an AI, and give them an easy way to reach a human for anything important.', 'https://farsec.com.pk/ai-chatbot-development-pakistan/', 'Chatbot design that hands over well']
  ];
  const credit = { yes: 1, partly: 0.5, no: 0, unsure: 0 };

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function progress() {
    const done = Q.filter(([k]) => form.elements[k] && form.elements[k].value).length;
    if (bar) bar.style.width = Math.round(done / Q.length * 100) + '%';
  }
  form.addEventListener('change', progress);

  // Pure scoring, kept separate so it can be tested.
  function assess(answers) {
    let got = 0, max = 0;
    const gaps = [];
    Q.forEach(([k, w, area, fix, link, linkText]) => {
      const v = answers[k];
      max += w;
      got += w * (credit[v] || 0);
      if (v !== 'yes') gaps.push({ w: w * (1 - (credit[v] || 0)), area, fix, link, linkText, unsure: v === 'unsure' });
    });
    const score = Math.round(got / max * 100);
    const level = score >= 80 ? 'low' : score >= 55 ? 'medium' : 'high';
    gaps.sort((a, b) => b.w - a.w);
    return { score, level, gaps };
  }
  window.__aicheckAssess = assess;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    out.textContent = '';
    const missing = Q.filter(([k]) => !form.elements[k].value);
    if (missing.length) {
      const p = el('p', 'form-status', 'Please answer all ' + Q.length + ' questions (' + missing.length + ' left). "Not sure" is a fine answer.');
      p.dataset.kind = 'error';
      out.appendChild(p);
      out.focus();
      return;
    }
    const answers = {};
    Q.forEach(([k]) => { answers[k] = form.elements[k].value; });
    const r = assess(answers);
    const label = { low: 'Low risk', medium: 'Medium risk', high: 'High risk' }[r.level];
    const grade = { low: 'A', medium: 'C', high: 'F' }[r.level];
    const verdict = {
      low: 'Strong basics. Keep testing after every model, prompt or tool change.',
      medium: 'Several gaps an attacker could use. Fix the top three before you add new features or data.',
      high: 'High risk. A determined user could probably make this bot leak data or take actions it should not. Fix the top three items before going live, or limit what the bot can reach.'
    }[r.level];

    const head = el('div', 'score-head');
    head.appendChild(el('div', 'grade grade-' + grade, String(r.score)));
    const t = el('div');
    t.append(el('h3', '', label + ': ' + r.score + ' / 100'), el('p', '', verdict));
    head.appendChild(t);
    out.appendChild(head);

    if (r.gaps.length) {
      out.appendChild(el('p', 'check-group', 'Your fix list, most important first'));
      const list = el('ul', 'check-list');
      r.gaps.slice(0, 6).forEach((g, i) => {
        const li = el('li', 'check-item ' + (i < 3 ? 'st-fail' : 'st-warn'));
        const dot = el('span', 'check-dot', String(i + 1));
        dot.setAttribute('aria-hidden', 'true');
        const body = el('div');
        body.appendChild(el('strong', '', g.area + (g.unsure ? ' (not sure counts as a gap until checked)' : '')));
        body.appendChild(el('p', '', g.fix));
        const a = el('a', '', g.linkText);
        a.href = g.link;
        const p = el('p', 'fix');
        p.appendChild(a);
        body.appendChild(p);
        li.append(dot, body);
        list.appendChild(li);
      });
      out.appendChild(list);
      if (r.gaps.length > 6) out.appendChild(el('p', 'tool-hint', (r.gaps.length - 6) + ' smaller gap(s) not shown. Fix the ones above first.'));
    }

    out.appendChild(el('p', 'check-group', 'How FarSec can help'));
    const help = el('ul', 'check-list');
    [['AI & LLM security testing: we attack your chatbot, RAG assistant or agent the way a real user would, and map every finding to the OWASP Top 10 for LLM applications.', 'https://farsec.com.pk/ai-security-testing-pakistan/', 'AI & LLM security testing'],
     ['Secure AI chatbot development: website and WhatsApp assistants in English, Urdu and Arabic, built with least privilege, human approval and testing from day one.', 'https://farsec.com.pk/ai-chatbot-development-pakistan/', 'Secure AI chatbot development']].forEach(([txt, link, lt]) => {
      const li = el('li', 'check-item st-pass');
      const dot = el('span', 'check-dot', '→');
      dot.setAttribute('aria-hidden', 'true');
      const body = el('div');
      body.appendChild(el('p', '', txt));
      const a = el('a', '', lt);
      a.href = link;
      const p = el('p', 'fix');
      p.appendChild(a);
      body.appendChild(p);
      li.append(dot, body);
      help.appendChild(li);
    });
    out.appendChild(help);

    const cta = el('div', 'tool-cta');
    cta.appendChild(el('p', '', 'Questions about your result? Ask our assistant any time, or email info@farsec.com.pk.'));
    const chat = document.querySelector('.fc-btn');
    if (chat) {
      const b = el('button', 'btn-primary', 'Ask FarSec');
      b.type = 'button';
      b.style.cssText = 'border:0;cursor:pointer;font:inherit;font-weight:600';
      b.addEventListener('click', () => { if (chat.getAttribute('aria-expanded') !== 'true') chat.click(); });
      cta.appendChild(b);
    } else {
      const a = el('a', 'btn-primary', 'Email info@farsec.com.pk');
      a.href = 'mailto:info@farsec.com.pk';
      cta.appendChild(a);
    }
    out.appendChild(cta);
    out.appendChild(el('p', 'tool-hint', 'Your answers stay in your browser. Nothing is sent to us unless you contact us. This is a quick self-check, not a security test.'));
    out.focus();
  });
})();
