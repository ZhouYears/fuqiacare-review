(() => {
  const root = document.querySelector('.inner');
  if (!root) return;
  root.querySelectorAll('[data-js]').forEach(el => { el.hidden = false; });

  // The service chooser is also an ordinary GET form when JavaScript is unavailable.
  const chooser = root.querySelector('[data-chooser]');
  if (chooser) {
    const matches = root.querySelector('#matches');
    const cards = [...matches.querySelectorAll('[data-service]')];
    const total = matches.querySelector('[data-total]');
    function filterServices() {
      const needs = new FormData(chooser).getAll('need');
      cards.forEach(card => { card.hidden = needs.length > 0 && !needs.includes(card.dataset.service); });
      matches.querySelector('.in-advice').hidden = needs.length > 0;
      matches.querySelector('[data-quote]').dataset.quote = needs.join(',');
      total.textContent = needs.length ? `为爸妈找到 ${needs.length} 项服务` : '七项上门养老服务';
      const url = new URL(location.href);
      url.searchParams.delete('need');
      for (const need of needs) url.searchParams.append('need', need);
      try {history.replaceState(history.state, '', url)} catch { /* Some embedded browsers disallow history changes. */ }
    }
    chooser.addEventListener('change', () => filterServices());
    // Resume a filtered list on static hosting as well as server-rendered pages.
    const selected=new URL(location.href).searchParams.getAll('need');
    if (selected.length) {
      chooser.querySelectorAll('[name="need"]').forEach(input => { input.checked = selected.includes(input.value); });
      filterServices();
    }
    chooser.addEventListener('submit', event => {
      event.preventDefault();
      filterServices();
      matches.focus({ preventScroll: true });
      matches.scrollIntoView({ block: 'start' });
    });
    chooser.querySelector('.in-reset').addEventListener('click', event => {
      event.preventDefault();
      chooser.querySelectorAll('input').forEach(input => { input.checked = false; });
      filterServices();
    });
  }

  const checklist = root.querySelector('.in-checklist');
  if (checklist) {
    const key = 'fqbb.checklist.v1';
    const inputs = [...checklist.querySelectorAll('[type="checkbox"]')];
    const note = checklist.querySelector('[data-save-note]');
    const count = checklist.querySelector('[data-checked]');
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      inputs.forEach((input, i) => { input.checked = saved?.[i] === true; });
    } catch { /* Local storage may be turned off by the visitor. */ }

    function refresh() {
      const states = inputs.map(input => input.checked);
      const n = states.filter(Boolean).length;
      count.textContent = `${n} / ${states.length}${n === states.length ? ' 已核对' : ''}`;
      try {
        if (n) localStorage.setItem(key, JSON.stringify(states));
        else localStorage.removeItem(key);
        note.textContent = '勾选状态仅保存在当前浏览器。';
      } catch {
        note.textContent = '浏览器未开启本地存储，关闭页面后勾选会清空。';
      }
    }
    refresh();
    checklist.addEventListener('change', refresh);
    checklist.querySelector('[data-clear]').addEventListener('click', () => {
      inputs.forEach(input => { input.checked = false; });
      refresh();
    });
    checklist.querySelector('[data-print]').addEventListener('click', () => {
      document.body.classList.add('in-print-only');
      window.print();
    });
    window.addEventListener('afterprint', () => document.body.classList.remove('in-print-only'));
  }

  const search = root.querySelector('.in-search input');
  if (search) {
    const all = [...root.querySelectorAll('.faq-list details')];
    const empty = root.querySelector('.in-empty');
    function filterQuestions() {
      const words = search.value.trim().toLowerCase().split(/[\s，,]+/).filter(Boolean);
      all.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.hidden = !words.every(word => text.includes(word));
      });
      empty.hidden = all.some(item => !item.hidden);
    }
    search.addEventListener('input', filterQuestions);
    filterQuestions();
  }

  const filters = root.querySelectorAll('[data-filter]');
  filters.forEach(btn => btn.addEventListener('click', () => {
    const category = btn.dataset.filter;
    filters.forEach(option => option.setAttribute('aria-pressed', String(option === btn)));
    root.querySelectorAll('[data-category]').forEach(card => {
      card.hidden = !!category && card.dataset.category !== category;
    });
  }));
})();
