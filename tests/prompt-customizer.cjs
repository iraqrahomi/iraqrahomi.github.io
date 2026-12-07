const {JSDOM}=require('jsdom');
const fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const data=JSON.parse(fs.readFileSync('data/prompts.json'));
const dom=new JSDOM(fs.readFileSync('pages/ai.html','utf8'),{url:'https://iraqrahomi.github.io/pages/ai.html',runScripts:'outside-only'}),w=dom.window,d=w.document;let copied='';
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};w.CyberAr={fetchJSON:async()=>data,normalize:x=>x.toLowerCase()};w.navigator.clipboard={writeText:async t=>{copied=t}};
w.eval(fs.readFileSync('js/prompts.js','utf8'));await new Promise(r=>setTimeout(r,10));
const open=()=>d.querySelector('#prompt-list .secondary').click();open();
assert.equal(d.querySelectorAll('#prompt-dialog textarea').length,2);assert.equal(d.querySelector('#prompt-result').open,false);
const input=d.querySelector('#prompt-changes'),build=d.querySelector('#build-prompt');input.value='  ';build.click();assert.match(d.querySelector('#build-status').textContent,/اكتب/);assert.equal(d.activeElement,input);
input.value='<b data-probe>طلب $& [خاص]</b>';input.dispatchEvent(new w.Event('input',{bubbles:true}));build.click();const result=d.querySelector('#prompt-editor').value;assert.ok(result.startsWith('طلبي وتعديلاتي\n'+input.value));assert.equal(d.querySelector('[data-probe]'),null);assert.equal(d.querySelector('#prompt-result').open,true);d.querySelector('#copy-custom').click();await Promise.resolve();assert.equal(copied,result);
input.value='طلب آخر';input.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(d.querySelector('#copy-custom').disabled,true);build.click();assert.ok(!d.querySelector('#prompt-editor').value.includes('data-probe'));d.querySelector('#close-dialog').click();open();assert.equal(input.value,'');assert.equal(d.querySelector('#prompt-result').open,false);
dom.window.close();console.log('PASS: one-field flow, empty input, literal text, final copy, rebuild, reset.');
})().catch(e=>{console.error(e);process.exitCode=1});
