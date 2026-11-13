(async function () {
  const list = document.getElementById('prompt-list');
  const select = document.getElementById('prompt-category');
  const status = document.getElementById('prompt-status');
  try {
    const response = await fetch('../data/prompts.json');
    if (!response.ok) throw new Error('Could not load prompts');
    const data = await response.json();
    const cards = [];
    for (const category of data.categories) {
      const option = document.createElement('option');
      option.value = category.id;
      option.textContent = category.title;
      select.append(option);
      for (const prompt of category.prompts) {
        const card = document.createElement('article');
        card.className = 'prompt-card';
        const label = document.createElement('span');
        label.className = 'prompt-category-label';
        label.textContent = category.title;
        const heading = document.createElement('h2');
        heading.textContent = prompt.title;
        const text = document.createElement('p');
        text.textContent = prompt.text;
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.textContent = 'نسخ البرومبت';
        copy.setAttribute('aria-label', 'نسخ ' + prompt.title);
        copy.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(prompt.text);
            status.textContent = 'تم نسخ «' + prompt.title + '»';
          } catch {
            const selection = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(text);
            selection.removeAllRanges();
            selection.addRange(range);
            status.textContent = 'حدّدنا النص. انسخه من قائمة النسخ في جهازك.';
          }
        });
        card.append(label, heading, text, copy);
        list.append(card);
        cards.push({ card, category: category.id });
      }
    }
    const filter = () => {
      let count = 0;
      for (const item of cards) {
        item.card.hidden = Boolean(select.value && item.category !== select.value);
        if (!item.card.hidden) count++;
      }
      status.textContent = count + ' برومبت';
    };
    select.addEventListener('change', filter);
    filter();
  } catch {
    status.textContent = 'تعذّر تحميل البرومبتات. أعد تحميل الصفحة للمحاولة.';
  }
})();
