// Menu, header and scroll effects. Every page reads fully without this file.
{
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Phone menu
  const menuButton = document.querySelector('.menu-button');
  const mobileNav = document.getElementById('mobile-nav');
  const setMobile = open => {
    mobileNav.hidden = !open;
    menuButton.textContent = open ? 'Close' : 'Menu';
    menuButton.setAttribute('aria-expanded', open);
    header.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuButton.addEventListener('click', () => setMobile(mobileNav.hidden));
  mobileNav.addEventListener('click', e => e.target.closest('a') && setMobile(false));
  matchMedia('(min-width: 768px)').addEventListener('change', () => setMobile(false));

  // Research menu
  const wrap = document.querySelector('.research-menu');
  const button = wrap.querySelector('button');
  const panel = document.getElementById('research-menu');
  let timer, openedAt = 0;
  const setMenu = open => {
    clearTimeout(timer);
    panel.hidden = !open;
    button.setAttribute('aria-expanded', open);
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    wrap.addEventListener('mouseenter', () => {
      if (panel.hidden) openedAt = performance.now();
      setMenu(true);
    });
    wrap.addEventListener('mouseleave', () => { timer = setTimeout(setMenu, 180, false); });
  }
  // A click just after the pointer opened the menu keeps it open.
  button.addEventListener('click', () => setMenu(panel.hidden || performance.now() - openedAt < 700));
  wrap.addEventListener('focusout', e => { if (!wrap.contains(e.relatedTarget)) setMenu(false); });
  document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!panel.hidden) { setMenu(false); button.focus(); }
    if (!mobileNav.hidden) { setMobile(false); menuButton.focus(); }
  });

  // Team page: sort the portraits, with a heading for each level or field
  const faces = document.getElementById('faces');
  if (faces) {
    const list = faces.querySelector('ul');
    const people = [...list.children];
    const levels = faces.dataset.levels.split(';');
    const sortBy = document.getElementById('sort-by');
    const listOf = items => {
      const ul = list.cloneNode(false);
      ul.append(...items.map(li => li.cloneNode(true)));
      return ul;
    };
    const show = () => {
      if (sortBy.value === 'az') return faces.replaceChildren(listOf(people));
      const areasOf = li => li.dataset.areas.split(';').filter(Boolean);
      const byLevel = sortBy.value === 'level';
      const names = byLevel ? levels : [...new Set(people.flatMap(areasOf)), 'Field to follow'];
      faces.replaceChildren(...names.flatMap(name => {
        const group = people.filter(li => byLevel ? li.dataset.level === name
          : areasOf(li).length ? areasOf(li).includes(name) : name === 'Field to follow');
        if (!group.length) return [];
        const title = document.createElement('h3');
        title.className = 'group-title';
        title.textContent = name;
        return [title, listOf(group)];
      }));
    };
    sortBy.addEventListener('change', show);
    document.getElementById('sort').hidden = false;
    if (sortBy.value !== 'az') show();
  }

  // Publications page: search, year and kind work together
  const papers = document.getElementById('papers');
  if (papers) {
    // Lower case, no accents, only letters and digits. A search matches from the start of a word,
    // so that "dent" finds "dented" but not "dependent".
    const plain = s => ' ' + s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
    const groups = [...papers.children].map(section => ({ section, year: section.dataset.year,
      rows: [...section.querySelectorAll('li')].map(li => ({ li, kind: li.dataset.kind,
        words: plain(li.textContent + ' ' + section.dataset.year) })) }));
    const search = document.getElementById('paper-search');
    const year = document.getElementById('paper-year');
    const buttons = [...document.querySelectorAll('.paper-kinds button')];
    const more = document.getElementById('paper-more');
    const rest = document.getElementById('paper-rest');
    const FIRST = 25; // the list opens on the newest papers, until somebody searches or asks for all
    let kind = buttons[0].dataset.kind; // opens on the journal papers
    let all = false;
    const show = () => {
      const wanted = plain(search.value).split(' ').filter(Boolean);
      const found = { '': 0 };
      const short = !all && !wanted.length && !year.value;
      let shown = 0;
      for (const group of groups) {
        let any = false;
        for (const row of group.rows) {
          const match = (!year.value || year.value === group.year) && wanted.every(w => row.words.includes(' ' + w));
          if (match) {
            found['']++;
            found[row.kind] = (found[row.kind] || 0) + 1;
          }
          const visible = match && (!kind || kind === row.kind);
          if (visible) shown++;
          const listed = visible && !(short && shown > FIRST);
          row.li.hidden = !listed;
          if (listed) any = true;
        }
        group.section.hidden = !any;
      }
      for (const b of buttons) {
        b.setAttribute('aria-pressed', b.dataset.kind === kind);
        b.querySelector('span').textContent = found[b.dataset.kind] || 0;
      }
      document.getElementById('paper-count').textContent = `${shown} publication${shown === 1 ? '' : 's'}`;
      // The label above each title would only repeat the button, except where a kind holds books and articles.
      papers.classList.toggle('one-kind', !!kind && kind !== 'Books and other');
      rest.hidden = !short || shown <= FIRST;
      rest.querySelector('button').textContent = `Show all ${shown}`;
      document.getElementById('paper-none').hidden = found[''] > 0;
      // A search or a year says how much it found in the kinds not shown.
      const others = found[''] - shown;
      more.hidden = !others || !(wanted.length || year.value);
      more.querySelector('span').textContent = `${others} more in the other kinds.`;
    };
    search.addEventListener('input', show);
    year.addEventListener('change', show);
    for (const b of buttons) b.addEventListener('click', () => { kind = b.dataset.kind; all = false; show(); });
    rest.querySelector('button').addEventListener('click', () => { all = true; show(); });
    more.querySelector('button').addEventListener('click', () => { kind = ''; show(); });
    document.getElementById('paper-clear').addEventListener('click', () => {
      search.value = year.value = kind = '';
      show();
      search.focus();
    });
    document.getElementById('paper-tools').hidden = false;
    show(); // the browser may have kept a search from before
  }

  // Sections below the first screen rise into place as they are reached.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seen = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.replace('will-rise', 'u-rise');
        seen.unobserve(target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of document.querySelectorAll('.u-rise')) {
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.replace('u-rise', 'will-rise');
      seen.observe(el);
    }
  }
}
