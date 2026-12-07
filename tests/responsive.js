'use strict';
const preview = document.getElementById('preview');
document.getElementById('viewport').addEventListener('change',event => {
  const width = Number(event.target.value);
  if ([360,390,768,1280].includes(width)) preview.style.width = width + 'px';
});
document.getElementById('page').addEventListener('change',event => {
  const allowed = new Set([...event.target.options].map(option => option.value));
  if (allowed.has(event.target.value)) preview.src = event.target.value;
});
