// Effects for the portfolio. No libraries, no network requests.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover)').matches;

  // ---- Moving network behind the hero, with packets between nodes ----
  const canvas = $('#net'), ctx = canvas.getContext('2d'), hero = $('header');
  let W, H, nodes = [], visible = true, frame = 0;
  const cursor = { x: -999, y: -999 };
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(70, Math.round(W * H / 14000));
    nodes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .45, vy: (Math.random() - .5) * .45,
      r: 2 + Math.random() * 2.5, t: Math.random()
    }));
    paint();
  }
  function paint() {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 130) continue;
        ctx.strokeStyle = `rgba(18,104,184,${(1 - d / 130) * .4})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if ((i + j) % 9 === 0) {
          ctx.fillStyle = '#f0603f';
          ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * a.t, a.y + (b.y - a.y) * a.t, 2.6, 0, 7); ctx.fill();
        }
      }
      const m = Math.hypot(a.x - cursor.x, a.y - cursor.y);
      if (m < 170) {
        ctx.strokeStyle = `rgba(240,96,63,${1 - m / 170})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(cursor.x, cursor.y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(18,104,184,.6)';
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill();
    }
  }
  function tick() {
    frame = 0;
    for (const a of nodes) {
      a.x += a.vx; a.y += a.vy; a.t = (a.t + .008) % 1;
      if (a.x < 0 || a.x > W) a.vx *= -1;
      if (a.y < 0 || a.y > H) a.vy *= -1;
    }
    paint();
    run();
  }
  function run() { if (visible && !calm && !frame) frame = requestAnimationFrame(tick); }
  const sizer = new ResizeObserver(size); sizer.observe(hero);
  const watcher = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }); watcher.observe(hero);
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect();
    cursor.x = e.clientX - b.left; cursor.y = e.clientY - b.top;
    if (!calm) $('#monitor').style.transform =
      `perspective(1100px) rotateY(${(cursor.x / W - .5) * 7}deg) rotateX(${(.5 - cursor.y / H) * 4}deg)`;
  });
  hero.addEventListener('pointerleave', () => { cursor.x = cursor.y = -999; $('#monitor').style.transform = ''; });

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
  const texts = s => $$(s).map(e => e.textContent.trim());
  const commands = {
    help: () => ['Commands: ' + Object.keys(commands).join(', ') + ', clear'],
    whoami: () => [$('h1').textContent, ...$$('.about dl>div').map(d => d.children[0].textContent + ': ' + d.children[1].textContent)],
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

  // ---- Copy email ----
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText($('#ct a').textContent); b.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren($('#ct a')); b.textContent = 'Press Ctrl+C'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 2000);
  });
})();
