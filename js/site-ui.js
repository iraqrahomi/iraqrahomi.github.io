/* Shared, dependency-free navigation, search and reading controls. */
(() => {
  'use strict';
  if ('serviceWorker' in navigator) window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.site-menu-toggle');
  const navigation = document.getElementById('site-navigation');
  const more = document.querySelector('.site-more');
  const closeMenu = () => {
    header?.setAttribute('data-menu-open', 'false');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'فتح قائمة التنقل');
    if (more) more.open = false;
  };
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    header.setAttribute('data-menu-open', String(open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'إغلاق قائمة التنقل' : 'فتح قائمة التنقل');
  });
  navigation?.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('click', event => {
    if (header && !header.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header?.getAttribute('data-menu-open') === 'true') {
      closeMenu(); toggle?.focus();
    } else if (event.key === 'Escape' && more?.open) {
      more.open = false; more.querySelector('summary')?.focus();
    }
  });
  matchMedia('(min-width: 1101px)').addEventListener('change', closeMenu);

  const normalize = CyberAr.normalize;
  const sections = [
    ['مسار المبتدئ أساسيات الشبكات لينكس أمن الويب', '/pages/start.html', 'مسار تعلّم'],
    ['مكتبة الكتب والملخصات', '/pages/books.html', 'قسم'],
    ['دليل أدوات الأمن السيبراني', '/pages/tools.html', 'قسم'],
    ['تحديات CTF', '/pages/ctf.html', 'قسم'],
    ['أوامر Linux لينكس', '/pages/commands.html', 'مرجع'],
    ['مصادر التعلم والكورسات والشهادات', '/pages/resources.html', 'قسم'],
    ['استوديو البرومبتات الذكاء الاصطناعي', '/pages/ai.html', 'قسم'],
    ['مقالات الأمن السيبراني', '/pages/blog.html', 'قسم'],
    ['دليل نشر الموقع', '/pages/deploy.html', 'دليل'],
    ['عن CyberAr رحومي البراهيم', '/pages/about.html', 'تعريف']
  ].map(([title, url, kind]) => ({ title, url, kind, keywords: title }));
  const dialog = document.getElementById('site-search');
  const query = document.getElementById('site-query');
  const results = document.getElementById('site-search-results');
  const status = document.getElementById('site-search-status');
  const searchToggle = document.querySelector('.site-search-toggle');
  let indexPromise;
  let request = 0;
  let searchOpener;
  const localURL = path => {
    const checked = CyberAr.safeURL(path, false, null);
    if (!checked) return null;
    const url = new URL(checked, location.origin + '/');
    return url.origin === location.origin ? url.pathname + url.search + url.hash : null;
  };
  async function loadIndex() {
    if (indexPromise) return indexPromise;
    indexPromise = (async () => {
      const responses = await Promise.allSettled(['/data/articles.json', '/data/books.json', '/data/database.json'].map(CyberAr.fetchJSON));
      const entries = [...sections];
      let invalid = false;
      const articles = responses[0].status === 'fulfilled' && Array.isArray(responses[0].value) ? responses[0].value : [];
      articles.forEach(item => {
        if (!item || typeof item.title !== 'string') { invalid = true; return; }
        const url = localURL(item.url || '/pages/blog.html');
        if (url) entries.push({ title:item.title, url, kind:'مقال', keywords:item.title + ' ' + (item.excerpt || '') + ' ' + (Array.isArray(item.tags) ? item.tags.join(' ') : '') });
        else invalid = true;
      });
      const books = responses[1].status === 'fulfilled' && Array.isArray(responses[1].value?.books) ? responses[1].value.books : [];
      books.forEach(item => {
        if (!item || typeof item.title !== 'string') { invalid = true; return; }
        entries.push({ title:item.title, url:localURL(item.summaryUrl || '/pages/books.html?q=' + encodeURIComponent(item.title)) || '/pages/books.html', kind:item.summaryUrl ? 'كتاب وملخص' : 'كتاب', keywords:item.title + ' ' + (item.description || '') + ' ' + (Array.isArray(item.tags) ? item.tags.join(' ') : '') });
      });
      const tools = responses[2].status === 'fulfilled' ? responses[2].value?.tools || {} : {};
      Object.entries(tools).forEach(([category, items]) => {
        if (!Array.isArray(items)) { invalid = true; return; }
        items.forEach(item => {
          if (!item || typeof item.name !== 'string') { invalid = true; return; }
          entries.push({ title:item.name, url:'/pages/tools.html?category=' + encodeURIComponent(category) + '&q=' + encodeURIComponent(item.name), kind:'أداة', keywords:item.name + ' ' + (item.description || '') });
        });
      });
      return { entries, partial:invalid || responses.some(response => response.status === 'rejected') };
    })();
    const result = await indexPromise;
    if (result.partial) indexPromise = undefined;
    return result;
  }
  async function renderSearch() {
    const current = ++request;
    const text = normalize(query.value.trim());
    results.replaceChildren();
    if (!text) { status.textContent = 'اكتب كلمة للبحث في المقالات والكتب والأدوات.'; return; }
    status.textContent = 'جارٍ البحث…';
    let index;
    try { index = await loadIndex(); }
    catch { indexPromise = undefined; if (current === request) status.textContent = 'تعذّر البحث. تحقق من الاتصال وأعد المحاولة.'; return; }
    if (current !== request) return;
    const words = text.split(/\s+/);
    const matches = index.entries.filter(item => words.every(word => normalize(item.keywords).includes(word)))
      .sort((a,b) => Number(normalize(b.title).includes(text)) - Number(normalize(a.title).includes(text)));
    matches.slice(0,20).forEach(item => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      const type = document.createElement('small');
      link.href = item.url; link.textContent = item.title; type.textContent = item.kind;
      link.append(type); li.append(link); results.append(li);
    });
    status.textContent = (matches.length ? matches.length + ' نتيجة' + (matches.length > 20 ? ' · عرض أول 20' : '') : 'لا توجد نتائج. جرّب كلمة أخرى.') + (index.partial ? ' · بعض الفهارس غير متاحة حاليًا.' : '');
  }
  searchToggle?.addEventListener('click', () => {
    searchOpener = searchToggle; closeMenu(); dialog.showModal(); query.focus(); renderSearch();
  });
  document.querySelector('.site-search-close')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('close', () => { ++request; searchOpener?.focus(); });
  query?.addEventListener('input', renderSearch);
  window.addEventListener('online', () => { indexPromise = undefined; if (dialog?.open) renderSearch(); });

  // Build the table of contents from real article headings.
  const prose = document.querySelector('.prose-content');
  const headings = prose ? [...prose.querySelectorAll('h2')] : [];
  if (headings.length >= 3) {
    const toc = document.createElement('details'); toc.className = 'article-toc';
    const summary = document.createElement('summary'); summary.textContent = 'محتويات المقال';
    const list = document.createElement('ul');
    headings.forEach((heading, index) => {
      if (!heading.id) {
        let id = 'article-section-' + (index + 1);
        while (document.getElementById(id)) id += '-next';
        heading.id = id;
      }
      const li = document.createElement('li'); const link = document.createElement('a');
      link.href = '#' + encodeURIComponent(heading.id); link.textContent = heading.textContent.trim();
      li.append(link); list.append(li);
    });
    toc.append(summary,list); prose.prepend(toc);
  }
  function enhanceCopyBlocks(root = document) {
   root.querySelectorAll('pre, .cmd-block, .list-row').forEach(pre => {
    if (pre.querySelector('.code-copy')) return;
    if (pre.tagName !== 'PRE' && !pre.querySelector('code')) return;
    const text = (pre.querySelector('code') || pre).textContent;
    const button = document.createElement('button');
    button.type = 'button'; button.className = pre.tagName === 'PRE' ? 'code-copy' : 'code-copy code-copy-inline'; button.textContent = 'نسخ الكود';
    button.setAttribute('aria-label','نسخ المقطع البرمجي');
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); button.textContent = 'تم النسخ'; }
      catch { button.textContent = 'حدّد النص وانسخه يدويًا'; }
      setTimeout(() => { button.textContent = 'نسخ الكود'; },2500);
    }); pre.append(button);
   });
  }
  window.CyberArReading = Object.freeze({ enhance:enhanceCopyBlocks });
  enhanceCopyBlocks();
  const top = document.querySelector('.back-to-top');
  const updateTop = () => { if (top) top.hidden = window.scrollY < 700; };
  window.addEventListener('scroll',updateTop,{ passive:true }); updateTop();
  top?.addEventListener('click',() => {
    window.scrollTo({ top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    document.querySelector('.site-brand')?.focus({ preventScroll:true });
  });
})();
