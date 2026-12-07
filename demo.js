// The hero's story: words don't tick a chore, a photo does. It plays once on Ben's bins, then the
// visitor has the other two. Without script, or with reduced motion, the page starts where it ends.
(() => {
  const $ = s => document.querySelector(s);
  const cat = $('.cat'), asks = $('.asks'), screen = $('.screen'), camera = $('.camera'), finder = $('.finder');
  const flying = $('.flying'), pile = $('.pile'), prompt = $('.prompt'), heard = $('.heard');
  const say = $('.say'), take = $('.take'), again = $('.again');
  const chores = [...document.querySelectorAll('.chore')];
  const marks = [...document.querySelectorAll('.day .mark')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const DOUBTS = ['Photo?', 'Show me.', 'No photo, no tick.'];
  const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', FALL = 'cubic-bezier(0.5, 0, 0.8, 0.6)', SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)';
  const STOPPED = {};
  let run = 0, pending = null, doubts = 0, claims = 0, moving = [];

  const wait = (ms, mine) => new Promise((ok, no) => setTimeout(() => mine === run ? ok() : no(STOPPED), ms));
  const move = (el, frames, options) => moving.push(el.animate(frames, { easing: OUT, fill: 'both', ...options }));
  const pose = name => { cat.dataset.pose = name; };
  const ask = words => { if (words) asks.textContent = words; asks.classList.toggle('on', !!words); };
  const left = () => chores.filter(c => !c.classList.contains('done'));
  const name = chore => chore.querySelector('.what').textContent;

  function tally() {
    const next = left()[0], done = chores.length - left().length;
    $('.count b').textContent = done;
    marks.forEach((mark, n) => mark.classList.toggle('done', chores[n].classList.contains('done')));
    prompt.textContent = !next ? 'All done, and everyone saw it.' : next === chores[0] ? 'Ben’s turn: Bins out' : `Your turn: ${name(next)}`;
    say.hidden = take.hidden = !next;
    again.hidden = !!next;
  }

  function commit(chore) {
    const focused = chore.contains(document.activeElement) || document.activeElement === take;
    chore.classList.add('done');
    chore.querySelector('.status').textContent = `Done by ${chore.dataset.by} · ${chore.dataset.at}`;
    tally();
    if (focused) (left().length ? take : again).focus({ preventScroll: true });
  }

  function reset(chore) {
    chore.classList.remove('done', 'just');
    const status = chore.querySelector('.status');
    status.textContent = status.dataset.due;
  }

  // Ends whatever is running and keeps its result, so a press never waits for the story.
  function finish() {
    run++;
    moving.forEach(a => a.cancel());
    moving = [];
    pile.querySelectorAll('.said').forEach(el => el.classList.remove('said'));
    screen.classList.remove('shooting');
    camera.classList.remove('aimed', 'shut');
    flying.hidden = true;
    ask('');
    if (pending) commit(pending);
    pending = null;
    return run;
  }

  async function doubt(chore, mine) {
    const lines = chore.dataset.says.split('|'), el = document.createElement('p');
    el.className = 'claim';
    el.textContent = lines[chore.said = ((chore.said ?? -1) + 1) % lines.length];
    el.dataset.by = chore.dataset.by;
    el.dataset.slot = claims++ % 4;
    pile.querySelector(`[data-slot="${el.dataset.slot}"]`)?.remove();
    pile.append(el);
    const words = DOUBTS[Math.min(doubts++, DOUBTS.length - 1)];
    if (still.matches) {
      pose('whistle');
      ask(words);
      return;
    }
    const tilt = getComputedStyle(el).rotate, row = chore.getBoundingClientRect();
    el.style.rotate = 'none';  // measured straight
    const at = el.getBoundingClientRect();
    el.style.rotate = '';
    const x = row.left + row.width / 2 - at.width * 0.62 - at.left, y = row.top + row.height / 2 - at.top - at.height / 2;
    const rise = matchMedia('(max-width: 1000px)').matches ? 40 : -70;
    el.classList.add('said');
    move(el, [
      { opacity: 0, rotate: '0deg', transform: `translate(${x + Math.min(rise, 0)}px, ${y + Math.max(rise, 0)}px) scale(0.9)` },
      { opacity: 1, rotate: '0deg', transform: `translate(${x}px, ${y}px)` }], { duration: 440, easing: SPRING });
    await wait(1100, mine);
    pose('whistle');
    ask(words);
    move(el, [
      { rotate: '0deg', transform: `translate(${x}px, ${y}px)` },
      { rotate: '-8deg', transform: `translate(${x - 26}px, ${y - 30}px)`, offset: 0.32, easing: FALL },
      { rotate: tilt, transform: 'none', offset: 0.78, easing: 'ease-out' },
      { rotate: tilt, transform: 'translateY(-8px)', offset: 0.89, easing: 'ease-in' },
      { rotate: tilt, transform: 'none' }], { duration: 840 });
    await wait(400, mine);
    el.classList.remove('said');
    await wait(700, mine);
  }

  async function photo(chore, mine) {
    pending = chore;
    if (!still.matches) {
      camera.querySelector('.what').textContent = name(chore);
      finder.querySelector('img').src = flying.src = chore.querySelector('.proof').src;
      ask('');
      pose('lazy');
      screen.classList.add('shooting');
      await wait(440, mine);
      camera.classList.add('aimed');
      await wait(560, mine);
      camera.classList.add('shut');
      await wait(240, mine);
      const s = screen.getBoundingClientRect(), f = finder.getBoundingClientRect(), t = chore.querySelector('.proof').getBoundingClientRect();
      const k = t.width / f.width, cut = (f.height - f.width) / 2;
      Object.assign(flying.style, { left: `${f.left - s.left}px`, top: `${f.top - s.top}px`, width: `${f.width}px`, height: `${f.height}px` });
      flying.hidden = false;
      move(flying, [
        { transform: 'none', clipPath: 'inset(0px 0px round 4px)' },
        { transform: `translate(${t.left - f.left}px, ${t.top - f.top - cut * k}px) scale(${k})`, clipPath: `inset(${cut}px 0px round ${10 / k}px)` }],
        { duration: 560, easing: 'cubic-bezier(0.6, 0, 0.2, 1)' });
      screen.classList.remove('shooting');
      await wait(550, mine);
      flying.hidden = true;
      camera.classList.remove('aimed', 'shut');
    }
    pending = null;
    ask('');
    commit(chore);
    if (!still.matches) {
      chore.classList.add('just');
      pose('leap');
      await wait(760, mine);
    }
    pose('approve');
  }

  async function rest(mine) {
    if (!left().length || still.matches) return;
    await wait(2600, mine);
    pose('lazy');
  }

  const play = act => () => {
    const mine = finish();
    act(mine).catch(e => { if (e !== STOPPED) throw e; });
  };
  const shoot = pick => play(async mine => {
    const chore = pick();
    heard.textContent = `Photo taken. ${name(chore)} is ticked off.`;
    await photo(chore, mine);
    await rest(mine);
  });

  say.addEventListener('click', play(async mine => {
    const chore = left()[0];
    heard.textContent = '';
    await doubt(chore, mine);
    heard.textContent = `${name(chore)} is not ticked off. No photo, no tick.`;
  }));
  take.addEventListener('click', () => {
    if (!pending || pending === chores[0]) return shoot(() => left()[0])();
    finish();  // a second press ends this photo, not the next chore's
    pose('approve');
  });
  chores.forEach(c => c.querySelector('.shoot')?.addEventListener('click', shoot(() => c)));
  again.addEventListener('click', play(async () => {
    chores.slice(1).forEach(reset);
    pile.replaceChildren();
    doubts = 0;
    heard.textContent = '';
    pose('lazy');
    tally();
    take.focus({ preventScroll: true });
  }));

  $('.try').hidden = false;
  tally();
  if (still.matches) return;
  reset(chores[0]);
  tally();
  pose('lazy');
  pending = chores[0];
  new IntersectionObserver((seen, watch) => {
    if (!seen.some(e => e.isIntersecting)) return;
    watch.disconnect();
    if (run) return;
    const mine = ++run;
    (async () => {
      await wait(1000, mine);
      await doubt(chores[0], mine);
      await wait(400, mine);
      await photo(chores[0], mine);
      await rest(mine);
    })().catch(e => { if (e !== STOPPED) throw e; });
  }, { threshold: 0.6 }).observe($('.phone'));
})();
