// Articles loader for the homepage and blog page
// Fetches articles from data/articles.json and renders them as cards.

(async function () {
  const grid = document.getElementById('latestArticles') || document.getElementById('articlesGrid');
  if (!grid) return;

  try {
    const res = await fetch('/data/articles.json');
    if (!res.ok) throw new Error('Could not load articles');
    const articles = await res.json();

    // Detect current page location to build correct relative URLs
    const inPagesFolder = window.location.pathname.includes('/pages/');
    const urlPrefix = inPagesFolder ? '' : 'pages/';

    const isHome = grid.id === 'latestArticles';
    const covers = { 'article-ad.html':'ad', 'book-black-hat-python.html':'bhp', 'article-burp.html':'burp', 'claude-skills.html':'claude', 'book-comptia-security-plus.html':'comptia', 'article-kali.html':'kali', 'linux-book-review.html':'linux', 'article-owasp.html':'owasp', 'book-bug-bounty-rfi.html':'rfi', 'book-hacker-roadmap.html':'roadmap', 'article-sqli.html':'sqli' };
    grid.innerHTML = (isHome ? articles.slice(0, 6) : articles).map(a => {
      const url = a.url ? (urlPrefix + a.url.replace(/^pages\//, '')) : '#';
      return `
      <article class="glass-card p-6 overflow-hidden hover:scale-105 transition" data-category="${a.category}" data-level="${a.level}">
        ${covers[(a.url || '').split('/').pop()] ? `<a href="${url}" tabindex="-1" aria-hidden="true"><img class="article-cover" src="/assets/articles/${covers[(a.url || '').split('/').pop()]}.svg" alt="" width="800" height="300" loading="lazy"></a>` : ''}
        <div class="flex items-center gap-2 mb-3">
          <span class="chip">${a.level}</span>
          <span class="text-xs text-slate-500">${a.readingTime}</span>
        </div>
        <h3 class="text-xl font-black mb-3 leading-tight text-slate-900"><a href="${url}">${a.title}</a></h3>
        <p class="text-slate-600 text-sm leading-relaxed mb-4">${a.excerpt}</p>
        <div class="flex flex-wrap gap-1 mb-4">
          ${a.tags.slice(0, 3).map(t => `<span class="chip-soft text-xs">#${t}</span>`).join('')}
        </div>
        <div class="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
          <span><i class="fa-regular fa-calendar ml-1"></i>${a.date}</span>
          <a href="${url}" class="text-blue-600 font-bold hover:text-blue-700">اقرأ المقال</a>
        </div>
      </article>
    `;
    }).join('');

    // Filtering
    const filters = document.querySelectorAll('#articleFilters .filter-btn');
    const levels = { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم' };
    const applyFilter = (button) => {
      filters.forEach(filter => {
        filter.classList.toggle('active', filter === button);
        filter.setAttribute('aria-pressed', String(filter === button));
      });
      grid.querySelectorAll('article').forEach(card => {
        const matches = button.dataset.level
          ? card.dataset.level === levels[button.dataset.level]
          : button.dataset.filter === 'all' || card.dataset.category === button.dataset.filter;
        card.hidden = !matches;
      });
    };
    filters.forEach(button => button.addEventListener('click', () => applyFilter(button)));
    const requestedLevel = new URLSearchParams(location.search).get('level') || location.hash.slice(1);
    const initialFilter = [...filters].find(button => button.dataset.level === requestedLevel) || filters[0];
    if (initialFilter) applyFilter(initialFilter);
  } catch (err) {
    grid.innerHTML = '<p class="text-slate-600 text-center col-span-full">تعذّر تحميل المقالات. حاول لاحقاً.</p>';
  }
})();
