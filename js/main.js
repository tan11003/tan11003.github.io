// Behaviour for the portfolio. No libraries, no network requests.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Gentle entrance. Everything is shown after 3 seconds in any case ----
  const reveal = $$('.card, .job, .tools>div');
  const show = el => el.classList.add('in');
  const revealer = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { revealer.unobserve(e.target); show(e.target); }
  }), { rootMargin: '0px 0px 80px' });
  reveal.forEach(el => { el.classList.add('rv'); revealer.observe(el); });
  setTimeout(() => reveal.forEach(show), 3000);

  // ---- Underline the menu entry of the section in view ----
  const links = $$('nav a:not(.logo)'), parts = links.map(a => $(a.hash));
  let queued = false;
  function mark() {
    queued = false;
    let now = -1;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) now = i; });
    if (scrollY > 0 && scrollY >= document.documentElement.scrollHeight - innerHeight - 4) now = parts.length - 1;
    links.forEach((a, i) => a.classList.toggle('now', i === now));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); mark();

  // ---- Terminal: answers come from the page itself, so edits stay in one place ----
  const out = $('#out'), input = $('#cmd'), past = [];
  let at = 0, job = 0;
  const fullName = $('h1').textContent;
  const texts = (s, r) => $$(s, r).map(e => e.textContent.trim());
  const commands = {
    help: () => ['Commands: ' + Object.keys(commands).join(', ') + ', clear'],
    whoami: () => [fullName, ...$$('.about dl>div').map(d => d.children[0].textContent + ': ' + d.children[1].textContent)],
    skills: () => $$('#sk>li').map(li => $('h3', li).textContent + ': ' + texts('li', li).join(', ')),
    experience: () => $$('#xp>li').flatMap(li => [$('h3', li).textContent, '  ' + $('.pos', li).textContent + ', ' + $('.when', li).textContent]),
    certs: () => [$('#cert h3').textContent + ' (' + $('#cert b').textContent + '), ' + $('#cert p').textContent],
    hunt: () => ['Demo with made-up events', '02:10:04  logon      failed x 24', '02:14:51  logon      success, same source', '02:15:30  process    encoded PowerShell', '02:16:02  task       new scheduled task', '! Pattern: brute force, then persistence', 'Next: isolate the host, keep the memory, reset the account'],
    contact: () => [$('#email').textContent]
  };
  function add(text, cls) {
    const p = document.createElement('p');
    p.textContent = text; if (cls) p.className = cls;
    out.append(p); out.scrollTop = out.scrollHeight;
  }
  function exec(raw) {
    const name = raw.trim().toLowerCase();
    if (!name) return;
    const id = ++job;
    past.push(raw); at = past.length;
    if (name === 'clear') { out.textContent = ''; return; }
    add(raw, 'c');
    const lines = Object.hasOwn(commands, name) ? commands[name]() : [`Unknown command: ${raw}. Type help.`];
    lines.forEach((l, i) => {
      const show = () => { if (id === job) add(l, l[0] === '!' ? 'hot' : ''); };
      calm ? show() : setTimeout(show, 90 * (i + 1));
    });
  }
  $('#cli').addEventListener('submit', e => { e.preventDefault(); exec(input.value); input.value = ''; });
  input.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = past[at] || '';
  });
  $$('.cmds button').forEach(b => b.addEventListener('click', () => exec(b.textContent)));
  exec('whoami');

  // ---- Copy email ----
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText($('#email').textContent); b.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren($('#email')); b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => { b.textContent = 'Copy email'; }, 2000);
  });
})();
