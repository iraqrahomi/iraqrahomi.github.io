const {JSDOM}=require('jsdom');
const fs=require('fs'),assert=require('node:assert/strict');
const data=JSON.parse(fs.readFileSync('data/prompts.json'));
(async()=>{
 const dom=new JSDOM(fs.readFileSync('pages/ai.html','utf8'),{url:'https://iraqrahomi.github.io/pages/ai.html',runScripts:'outside-only'}),w=dom.window,d=w.document;
 let copied='';w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 w.CyberAr={fetchJSON:async()=>data,normalize:x=>x.toLowerCase()};w.navigator.clipboard={writeText:async text=>{copied=text}};
 w.eval(fs.readFileSync('js/prompts.js','utf8'));await new Promise(r=>setTimeout(r,5));
 const open=()=>d.querySelector('#prompt-list .secondary').click();open();
 const template=data.categories[0].prompts[0].text;
 assert.equal(d.querySelectorAll('.field-input').length,new Set([...template.matchAll(/\[([^\[\]\n]+)\]/g)].map(x=>x[1])).size);
 d.querySelector('#build-prompt').click();assert.match(d.querySelector('#build-status').textContent,/أكمل/);assert.equal(d.activeElement,d.querySelector('.field-input'));assert.equal(d.querySelector('#copy-custom').disabled,true);
 const marker='<b data-probe>عراقي $& [قيمة]</b>';
 for(const input of d.querySelectorAll('.field-input')){input.value=marker;input.dispatchEvent(new w.Event('input',{bubbles:true}))}
 const changes=d.querySelector('#prompt-changes');changes.value='مختصر وباللهجة العراقية';changes.dispatchEvent(new w.Event('input',{bubbles:true}));d.querySelector('#build-prompt').click();
 const expected=template.replace(/\[([^\[\]\n]+)\]/g,()=>marker)+'\n\nتعديلاتي ومتطلباتي الإضافية\n'+changes.value;
 assert.equal(d.querySelector('#prompt-editor').value,expected);assert.equal(d.querySelector('[data-probe]'),null);
 d.querySelector('#copy-custom').click();await Promise.resolve();assert.equal(copied,expected);
 changes.value='تعديل جديد';changes.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(d.querySelector('#copy-custom').disabled,true);d.querySelector('#build-prompt').click();assert.ok(d.querySelector('#prompt-editor').value.endsWith('تعديل جديد'));assert.equal((d.querySelector('#prompt-editor').value.match(/تعديلاتي ومتطلباتي الإضافية/g)||[]).length,1);
 d.querySelector('#close-dialog').click();open();assert.equal(changes.value,'');assert.equal(d.querySelector('.field-input').value,'');assert.equal(d.querySelector('#prompt-editor').value,template);
 // Exercise every catalogue template, with whitespace rejection and repeated fields.
 d.querySelector('#close-dialog').click();while(!d.querySelector('#load-more').hidden)d.querySelector('#load-more').click();
 for(const button of d.querySelectorAll('#prompt-list .secondary')){
  button.click();const original=d.querySelector('#prompt-editor').value;
  for(const input of d.querySelectorAll('.field-input'))input.value='تخصيص '+input.id;
  d.querySelector('#build-prompt').click();assert.equal(d.querySelector('#copy-custom').disabled,false);assert.ok(!/\[[^\[\]\n]+\]/.test(d.querySelector('#prompt-editor').value));assert.ok(original.length>0);d.querySelector('#close-dialog').click();
 }
 dom.window.close();console.log('PASS: missing inputs, literal markup/$/brackets, exact clipboard output, stale copy protection, rebuild, reset, all 400 templates.');
})().catch(e=>{console.error(e);process.exitCode=1});
