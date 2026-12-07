const vm=require('vm'),fs=require('fs');
const script=fs.readFileSync(process.argv[2]||'sw.js','utf8');
const output=[];
async function test(name,fn){try{await fn();output.push({name,status:'pass'})}catch(error){output.push({name,status:'fail',evidence:error.message})}}
function assert(value,msg){if(!value)throw Error(msg)}
function env({offline=false,initial={},status=200,cacheFails=false,optionalFails=false}={}){
 const callbacks={},entries=new Map(Object.entries(initial));let putKeys=[],addKeys=[],deleted=[],claimed=false,installRequests=[],networkOptions=[];
 const cache={match:async key=>entries.get(String(key)),put:async(key,response)=>{putKeys.push(key);entries.set(key,response)},addAll:async keys=>{installRequests.push(...keys);addKeys.push(...keys.map(key=>typeof key==='string'?key:new URL(key.url).pathname))},add:async key=>{if(optionalFails)throw Error('Optional cache failure');addKeys.push(typeof key==='string'?key:new URL(key.url).pathname)}};
 const context={self:{location:{origin:'https://iraqrahomi.github.io'},addEventListener:(name,fn)=>callbacks[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>claimed=true}},URL,Request,AbortController,Response,setTimeout,clearTimeout,
  fetch:async(request,options)=>{networkOptions.push(options);if(offline)throw Error('Offline');return new Response('live',{status})},
  caches:{open:async()=>{if(cacheFails)throw Error('No storage');return cache},keys:async()=>['cyberref-v7','unrelated-project'],delete:async k=>deleted.push(k)}};
 vm.runInNewContext(script,context);
 async function request(path,{method='GET',mode='navigate',destination='document'}={}){let promise;callbacks.fetch({request:{url:'https://iraqrahomi.github.io'+path,method,mode,destination},respondWith:p=>promise=p});return promise?await promise:null}
 return {callbacks,request,putKeys,addKeys,deleted,context,installRequests,networkOptions};
}
(async()=>{
 await test('offline: cached visited document remains available',async()=>{let e=env({offline:true,initial:{'https://iraqrahomi.github.io/pages/start.html':new Response('cached')}});assert(await(await e.request('/pages/start.html')).text()==='cached','Cached page lost')});
 await test('offline: uncached app document receives explicit 503 fallback',async()=>{let e=env({offline:true,initial:{'https://iraqrahomi.github.io/offline.html':new Response('offline explanation')}});let r=await e.request('/pages/tools.html');assert(r.status===503,'Missing offline status');assert((await r.text()).includes('explanation'),'Missing explanation')});
 await test('PDF downloads: worker does not intercept or cache bytes',async()=>{let e=env();assert(await e.request('/books/black-hat-python.pdf')===null,'PDF intercepted');assert(!e.putKeys.length,'PDF cached')});
 await test('other same-origin projects: worker leaves Network Pulse alone',async()=>{let e=env();assert(await e.request('/network-pulse-3d/dist/app.js')===null,'Unrelated project intercepted')});
 await test('cache: version/query variants use canonical static path',async()=>{let e=env();await e.request('/js/app.js?v=a',{destination:'script',mode:'cors'});assert(e.putKeys[0]==='https://iraqrahomi.github.io/js/app.js','Unbounded query cache key')});
 await test('offline: cached CSS available without remote runtime',async()=>{let e=env({offline:true,initial:{'https://iraqrahomi.github.io/css/utilities.css':new Response('css')}});assert(await(await e.request('/css/utilities.css?v=1',{destination:'style'})).text()==='css','Offline CSS missing')});
 await test('install: an optional page failure does not discard core cache',async()=>{let e=env({optionalFails:true});let p;e.callbacks.install({waitUntil:x=>p=x});await p;assert(e.addKeys.includes('/offline.html')&&e.addKeys.includes('/css/offline.css'),'Offline core incomplete')});
 await test('activation: only this app old cache is deleted',async()=>{let e=env();let p;e.callbacks.activate({waitUntil:x=>p=x});await p;assert(e.deleted.join(',')==='cyberref-v7','Unrelated cache deleted')});
 await test('storage denied: live request still succeeds',async()=>{let e=env({cacheFails:true});assert((await e.request('/pages/start.html')).status===200,'Storage error broke network')});
 await test('404 remains a 404 even when a stale page exists',async()=>{let e=env({status:404,initial:{'https://iraqrahomi.github.io/pages/start.html':new Response('old')}});assert((await e.request('/pages/start.html')).status===404,'404 masked')});
 await test('server error: existing cached page can be used',async()=>{let e=env({status:503,initial:{'https://iraqrahomi.github.io/pages/start.html':new Response('old')}});assert(await(await e.request('/pages/start.html')).text()==='old','503 fallback lost')});
 await test('non-GET requests remain outside worker cache',async()=>{let e=env();assert(await e.request('/pages/start.html',{method:'POST'})===null,'POST intercepted')});
 await test('release update: precache bypasses stale browser HTTP entries',async()=>{let e=env();let p;e.callbacks.install({waitUntil:x=>p=x});await p;assert(e.installRequests.length>0&&e.installRequests.every(request=>request.cache==='reload'),'Core precache may reuse stale HTTP assets')});
 await test('release update: cached script is revalidated before falling back',async()=>{let e=env({initial:{'https://iraqrahomi.github.io/js/app.js':new Response('old')}});let result=await e.request('/js/app.js?v=new',{destination:'script'});assert(await result.text()==='live','Old cached script masked the new deployment');assert(e.networkOptions[0]?.cache==='no-cache','Script request did not revalidate HTTP cache')});
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(output,null,2));console.log(JSON.stringify(output,null,2));if(output.some(x=>x.status==='fail'))process.exitCode=1;
})()
