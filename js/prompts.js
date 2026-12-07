(async function () {
  const list = document.getElementById('prompt-list');
  const categories = document.getElementById('categories');
  const search = document.getElementById('prompt-search');
  const status = document.getElementById('prompt-status');
  const count = document.getElementById('result-count');
  const more = document.getElementById('load-more');
  const dialog = document.getElementById('prompt-dialog');
  const editor = document.getElementById('prompt-editor');
  const copyStatus = document.getElementById('copy-status');
  const changes = document.getElementById('prompt-changes');
  const buildStatus = document.getElementById('build-status');
  const copyCustom = document.getElementById('copy-custom');
  const editorLabel = document.getElementById('editor-label');
  let template = '';
  let active = '';
  let limit = 18;
  let opener;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }
  function prepare(prompt) {
    template = prompt.text;
    changes.value = '';
    buildStatus.textContent = '';
    copyStatus.textContent = '';
    copyCustom.disabled = false;
    copyCustom.textContent = 'نسخ البرومبت';
    editorLabel.textContent = 'البرومبت الأصلي';
    document.getElementById('prompt-result').open = false;
    document.getElementById('dialog-title').textContent = prompt.title;
    document.getElementById('dialog-category').textContent = prompt.categoryTitle;
    editor.value = template;
  }
  function markDirty() {
    copyCustom.disabled = true;
    buildStatus.textContent = 'اضغط «جهّز البرومبت» لتطبيق تعديلك.';
    copyStatus.textContent = '';
  }
  changes.addEventListener('input', markDirty);
  document.getElementById('build-prompt').addEventListener('click', () => {
    if (!changes.value.trim()) {
      buildStatus.textContent = 'اكتب طلبك أو التعديل الذي تريده أولًا.';
      changes.focus();
      return;
    }
    editor.value = 'طلبي وتعديلاتي\n' + changes.value.trim() + '\n\nالقالب المرجعي\n' + template + '\n\nطبّق طلبي على القالب. استنتج تفاصيل الحقول بين الأقواس من طلبي فقط، ولا تخمّن معلومات لم أذكرها. إذا نقصت معلومة أساسية، اسألني عنها. قدّم النتيجة المطلوبة مباشرة.';
    editorLabel.textContent = 'البرومبت جاهز — راجعه أو عدّله';
    document.getElementById('prompt-result').open = true;
    copyCustom.disabled = false;
    copyCustom.textContent = 'نسخ البرومبت النهائي';
    buildStatus.textContent = 'تم تجهيز النسخة النهائية بتفاصيلك وتعديلاتك.';
    copyStatus.textContent = '';
    editor.focus();
  });
  async function copyText(text, feedback) {
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = copyCustom.textContent.includes('النهائي') ? 'تم نسخ البرومبت النهائي. أصبح جاهزًا للاستخدام.' : 'تم نسخ البرومبت. خصّص الحقول قبل استخدامه.';
    } catch {
      editor.value = text;
      document.getElementById('prompt-result').open = true;
      if (!dialog.open) dialog.showModal();
      editor.focus();
      editor.select();
      copyStatus.textContent = 'انسخ النص المحدد باستخدام أمر النسخ في جهازك.';
    }
  }
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (opener?.isConnected) opener.focus(); });
  document.getElementById('copy-custom').addEventListener('click', () => copyText(editor.value, copyStatus));
  try {
    const data = await CyberAr.fetchJSON('../data/prompts.json');
    const prompts = data.categories.flatMap(category => category.prompts.map(prompt => ({
      ...prompt, categoryId: category.id, categoryTitle: category.title
    })));
    const normalize = CyberAr.normalize;
    function render() {
      const query = normalize(search.value.trim());
      const matches = prompts.filter(prompt =>
        (!active || prompt.categoryId === active) &&
        normalize(prompt.title + ' ' + prompt.summary + ' ' + prompt.categoryTitle).includes(query));
      list.replaceChildren();
      for (const prompt of matches.slice(0, limit)) {
        const card = element('article', 'prompt-card', '');
        const preview = element('button', 'secondary', 'معاينة وتخصيص');
        preview.type = 'button';
        preview.setAttribute('aria-label', 'معاينة وتخصيص ' + prompt.title);
        preview.addEventListener('click', () => {
          opener = preview;
          prepare(prompt);
          dialog.showModal();
        });
        const copy = element('button', 'primary', 'نسخ البرومبت');
        copy.type = 'button';
        copy.setAttribute('aria-label', 'نسخ ' + prompt.title);
        copy.addEventListener('click', () => {
          opener = copy;
          prepare(prompt);
          copyText(prompt.text, status);
        });
        const actions = element('div', 'card-actions', '');
        actions.append(preview, copy);
        card.append(element('span', 'tag', prompt.categoryTitle),
          element('h3', '', prompt.title), element('p', '', prompt.summary), actions);
        list.append(card);
      }
      count.textContent = matches.length + ' برومبت · عرض ' + Math.min(limit, matches.length);
      status.textContent = matches.length ? '' : 'لا توجد نتائج. جرّب كلمة أخرى أو صنفًا مختلفًا.';
      more.hidden = limit >= matches.length;
    }
    for (const category of [{ id: '', title: 'جميع المجالات', prompts }, ...data.categories]) {
      const button = element('button', 'category', category.title);
      button.type = 'button';
      button.append(element('span', '', String(category.prompts.length)));
      button.setAttribute('aria-pressed', String(category.id === active));
      button.addEventListener('click', () => {
        active = category.id;
        limit = 18;
        for (const peer of categories.children) peer.setAttribute('aria-pressed', String(peer === button));
        render();
      });
      categories.append(button);
    }
    search.addEventListener('input', () => { limit = 18; render(); });
    more.addEventListener('click', () => { limit += 18; render(); });
    render();
  } catch {
    status.textContent = 'تعذّر تحميل البرومبتات. أعد تحميل الصفحة للمحاولة.';
  }
})();
