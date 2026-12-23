// Effects for the portfolio. No libraries, no network requests.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover)').matches;

  // ---- Falling hex behind the hero. The bytes spell the text below; near the cursor they turn into letters ----
  const canvas = $('#net'), ctx = canvas.getContext('2d'), hero = $('header');
  const secret = 'HUYNH TRAN NHAT TAN * BLUE TEAM * DFIR * ';
  const CW = 34, CH = 22, TRAIL = 16;
  let W, H, cols = [], visible = true, frame = 0, last = 0;
  const cursor = { x: -999, y: -999 };
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const rows = Math.ceil(H / CH) + TRAIL;
    cols = Array.from({ length: Math.ceil(W / CW) }, () => ({
      y: Math.random() * rows, v: .12 + Math.random() * .22, s: Math.floor(Math.random() * secret.length)
    }));
    paint();
  }
  function paint() {
    ctx.clearRect(0, 0, W, H);
    ctx.font = '500 14px "JetBrains Mono", Consolas, monospace';
    cols.forEach((c, i) => {
      const x = i * CW + 6, head = Math.floor(c.y);
      const dim = W < 700 || x < W * .48 ? .13 : .6;   // stay quiet behind the text
      for (let k = 0; k < TRAIL; k++) {
        const row = head - k, y = row * CH;
        if (row < 0 || y > H + CH) continue;
        const ch = secret[(row + c.s) % secret.length];
        const near = Math.hypot(x + 8 - cursor.x, y - 5 - cursor.y) < 110;
        ctx.fillStyle = near ? '#ffffff' : `rgba(124,199,255,${(1 - k / TRAIL) * dim})`;
        ctx.fillText(near ? ch : ch.charCodeAt(0).toString(16).toUpperCase(), x, y);
      }
    });
  }
  function tick(now) {
    frame = 0;
    if (now - last > 40) {
      last = now;
      for (const c of cols) { c.y += c.v; if ((c.y - TRAIL) * CH > H) c.y = -Math.random() * 8; }
      paint();
    }
    run();
  }
  function run() { if (visible && !calm && !frame) frame = requestAnimationFrame(tick); }
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect();
    cursor.x = e.clientX - b.left; cursor.y = e.clientY - b.top;
    if (calm) paint();
    else $('#monitor').style.transform =
      `perspective(1100px) rotateY(${(cursor.x / W - .5) * 7}deg) rotateX(${(.5 - cursor.y / H) * 4}deg)`;
  });
  hero.addEventListener('pointerleave', () => { cursor.x = cursor.y = -999; $('#monitor').style.transform = ''; if (calm) paint(); });

  // ---- Headings decode themselves when they appear ----
  function decode(el) {
    const text = el.textContent, junk = '01<>/#$%&*+=?ABCDEF';
    if (calm) return;
    el.setAttribute('aria-label', text);
    let n = 0;
    const step = setInterval(() => {
      n += text.length / 18;
      const done = n >= text.length;
      el.textContent = done ? text : [...text].map((c, i) => i < n || c === ' ' ? c : junk[Math.random() * junk.length | 0]).join('');
      if (done) { clearInterval(step); el.removeAttribute('aria-label'); }
    }, 40);
  }

  // ---- Typed role ----
  const roles = ['incident response', 'digital forensics', 'log analysis'];
  if (!calm) {
    const el = $('#typed');
    let r = 0, n = roles[0].length, back = true;
    const type = () => {
      n += back ? -1 : 1;
      el.textContent = roles[r].slice(0, n) || '\u200b';
      let wait = back ? 35 : 75;
      if (back && n === 0) { back = false; r = (r + 1) % roles.length; }
      else if (!back && n === roles[r].length) { back = true; wait = 2200; }
      setTimeout(type, wait);
    };
    setTimeout(type, 2200);
  }

  // ---- Reveal on scroll ----
  const reveal = $$('main h2, .about p, .about dl, .skills li, .belt, .xp>li, .tw>*, .edu dl, .con>*');
  reveal.forEach(el => {
    el.classList.add('rv');
    const i = [...el.parentNode.children].indexOf(el);
    if (el.matches('.skills li')) el.style.setProperty('--d', (i % 3) * .1 + 's');
  });
  const revealer = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    revealer.unobserve(e.target);
    e.target.classList.add('in');
    if (e.target.matches('h2')) decode(e.target);
  }), { threshold: .12 });
  reveal.forEach(el => revealer.observe(el));

  // ---- Progress bar, menu state, experience line ----
  const links = $$('.nav a[href^="#"]:not(.logo)'), parts = links.map(a => $(a.getAttribute('href'))), xp = $('#xp');
  let queued = false;
  function scrolled() {
    queued = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    $('.nav').classList.toggle('on', y > 20);
    let now = -1;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) now = i; });
    if (y >= max - 4 && y > 0) now = parts.length - 1;
    links.forEach((a, i) => a.classList.toggle('now', i === now));
    const line = innerHeight * .65, b = xp.getBoundingClientRect();
    xp.style.setProperty('--p', Math.max(0, Math.min(1, (line - b.top - 36) / (b.height - 72))));
    [...xp.children].forEach(li => li.classList.toggle('hit', li.getBoundingClientRect().top + 40 < line));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(scrolled); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); scrolled();

  // ---- Skill cards: light follows the cursor ----
  if (mouse) $$('.skills li').forEach(c => c.addEventListener('pointermove', e => {
    const b = c.getBoundingClientRect();
    c.style.setProperty('--x', e.clientX - b.left + 'px'); c.style.setProperty('--y', e.clientY - b.top + 'px');
  }));

  // ---- Terminal: answers come from the page itself, so edits stay in one place ----
  const out = $('#out'), input = $('#cmd'), past = [];
  let at = 0, job = 0;
  const fullName = $('h1').textContent;
  const texts = s => $$(s).map(e => e.textContent.trim());
  const commands = {
    help: () => ['Commands: ' + Object.keys(commands).join(', ') + ', clear'],
    whoami: () => [fullName, ...$$('.about dl>div').map(d => d.children[0].textContent + ': ' + d.children[1].textContent)],
    skills: () => texts('#sk h3').map(t => '+ ' + t),
    experience: () => $$('#xp>li').flatMap(li => [$('h3', li).textContent, '  ' + $('span', li).innerHTML.split('<br>').join(', ')]),
    certs: () => $$('#certs>div').map(d => d.children[1].textContent + ', ' + d.children[0].textContent),
    hunt: () => ['Demo with made-up events', '02:10:04  logon      failed x 24', '02:14:51  logon      success, same source', '02:15:30  process    encoded PowerShell', '02:16:02  task       new scheduled task', '! Pattern: brute force, then persistence', 'Next: isolate the host, keep the memory, reset the account'],
    contact: () => [$('#ct a').textContent]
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
  decode($('h1'));

  // ---- Copy email ----
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText($('#ct a').textContent); b.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren($('#ct a')); b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 2000);
  });
})();
