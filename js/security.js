/* Text, URL and fetch boundaries shared by the catalogue renderers. */
(() => {
  'use strict';
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[character]);
  const normalize = value => String(value ?? '').slice(0, 512).normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي')
    .toLowerCase().trim().replace(/\s+/g, ' ');
  function safeURL(value, external = false, fallback = '#') {
    if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f\u007f]/.test(value)) return fallback;
    try {
      const url = new URL(value, document.baseURI);
      if (url.username || url.password) return fallback;
      if (url.origin === location.origin && ['https:', 'http:'].includes(url.protocol)) return value;
      return external && url.protocol === 'https:' ? value : fallback;
    } catch { return fallback; }
  }
  const urlKeys = new Set(['url','website','downloadUrl','summaryUrl','image']);
  function templateData(value, key = '') {
    if (typeof value === 'string') {
      const text = urlKeys.has(key) ? safeURL(value, key === 'url' || key === 'website', key === 'downloadUrl' || key === 'summaryUrl' ? '' : '#') : value;
      return escapeHTML(text);
    }
    if (Array.isArray(value)) return value.map(item => templateData(item, key));
    if (value && typeof value === 'object') {
      const result = Object.create(null);
      for (const [name, item] of Object.entries(value)) result[escapeHTML(name)] = templateData(item, name);
      return result;
    }
    return value;
  }
  async function fetchJSON(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, { signal:controller.signal, credentials:'omit' });
      if (!response.ok) throw new Error('Catalogue unavailable');
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  window.CyberAr = Object.freeze({ escapeHTML, normalize, safeURL, templateData, fetchJSON });
})();
