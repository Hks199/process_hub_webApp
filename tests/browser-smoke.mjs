// Isolated browser smoke test: the API below is synthetic and never contacts the backend.
import assert from 'node:assert/strict';
import { createServer as httpServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer as viteServer } from 'vite';

const roles=['MD','PC','AH','AE','BH','BE','OH','OE','VDR','DISCOM'];
let expire=false;
const api=httpServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Workbook-Sha256');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204).end();return;}
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  const route=new URL(req.url,'http://localhost').pathname.replace('/api/v1','');
  if(route==='/auth/login'){
    let raw='';for await(const chunk of req)raw+=chunk;const input=JSON.parse(raw);
    const identity=String(input.identifier).toUpperCase();const role=identity==='9876543210'||identity==='EMP-01'?'MD':roles.find(r=>identity===r||identity===`${r}@EXAMPLE.TEST`);
    if(!role||input.password!=='synthetic-password')return send(401,{error:'Invalid credentials or account temporarily locked'});
    return send(200,{token:`synthetic-${role}`,user:{id:role,name:`Test ${role}`,role}});
  }
  if(route==='/logout'){res.writeHead(204).end();return;}
  if(expire)return send(401,{error:'Session expired'});
  if(!req.headers.authorization?.startsWith('Bearer synthetic-'))return send(401,{error:'Authentication required'});
  if(route==='/cases/page'){
    const cursor=new URL(req.url,'http://localhost').searchParams.get('cursor');
    return send(200,{items:[{_id:cursor?'case-2':'case-1',status:'ADMIN_REVIEW',customer:{customerName:cursor?'Second Synthetic':'First Synthetic',customerCode:cursor?'TWO':'ONE',mobileNumber:'9999999999'}}],nextCursor:cursor?null:'next'});
  }
  if(route==='/process-customers'&&req.method==='POST')return send(201,{caseId:'case-new'});
  if(route==='/imports/customers/preview'&&req.method==='POST'){let bytes='';for await(const chunk of req)bytes+=chunk;assert.equal(bytes,'synthetic workbook bytes');return send(200,{sha256:'synthetic-sha',rows:[{row:2,customer:{customerName:'Excel Synthetic',mobileNumber:'9999999999'},documentTypes:['PAN'],errors:[],duplicate:false}]});}
  if(route==='/imports/customers/confirm'&&req.method==='POST'){let bytes='';for await(const chunk of req)bytes+=chunk;assert.equal(bytes,'synthetic workbook bytes');assert.equal(req.headers['x-workbook-sha256'],'synthetic-sha');return send(200,{jobId:'job',imported:1,duplicate:0,invalid:0,results:[{row:2,status:'IMPORTED'}]});}
  if(route==='/cases/case-new')return send(200,{_id:'case-new',__v:0,status:'ADMIN_REVIEW',customer:{customerName:'New Synthetic',customerCode:'NEW',mobileNumber:'9999999999'},materials:[],history:[],attachments:[],disbursements:[],availableTransitions:[]});
  if(route==='/cases/case-new/available-actions')return send(200,{caseId:'case-new',version:0,status:'ADMIN_REVIEW',availableTransitions:[],currentDepartments:['ADMIN'],responsibleRoles:['AH']});
  if(['/cases/case-new/uploads/pending','/cases/case-new/documents'].includes(route))return send(200,[]);
  if(['/users','/settings','/sessions','/imports/customers/jobs'].includes(route))return send(200,[]);
  if(route==='/notifications')return send(200,{items:[],hasMore:false});
  if(route==='/dashboard')return send(200,{total:0,pendingFollowUps:0,overdueFollowUps:0,byStatus:[],stageAging:[]});
  return send(404,{error:'Not found'});
});
await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));
process.env.VITE_API_URL=`http://127.0.0.1:${api.address().port}/api/v1`;
const vite=await viteServer({server:{host:'127.0.0.1',port:0,hmr:false},appType:'spa'});
const profile=await mkdtemp(path.join(tmpdir(),'process-hub-browser-test-'));
let browser, socket;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try {
  await vite.listen();
  const origin=`http://127.0.0.1:${vite.httpServer.address().port}`;
  const executable=process.env.PROCESS_HUB_TEST_BROWSER||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  browser=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore',windowsHide:true});
  let port;
  for(let i=0;i<100;i++){try{port=Number((await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break;}catch{await sleep(100);}}
  if(!port)throw new Error('Browser did not start');
  const target=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let sequence=0;const waiting=new Map();socket.onmessage=event=>{const message=JSON.parse(event.data);if(message.id&&waiting.has(message.id)){const {resolve,reject}=waiting.get(message.id);waiting.delete(message.id);message.error?reject(new Error(message.error.message)):resolve(message.result);}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;waiting.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.text);return result.result.value;};
  const until=async expression=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await sleep(100);}throw new Error(`Timed out: ${expression}`);};
  const input=async(selector,value)=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  const click=async text=>evaluate(`(()=>{const el=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===${JSON.stringify(text)});if(!el)throw Error('button not found');el.click()})()`);
  await call('Page.enable');await call('Runtime.enable');await call('Page.navigate',{url:origin});await until("!!document.querySelector('input[autocomplete=username]')");
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.equal(await evaluate("document.activeElement?.getAttribute('autocomplete')"),'username');
  await input('input[autocomplete=username]','missing');await input('input[autocomplete=current-password]','wrong');await click('Sign in');await until("document.body.innerText.includes('Invalid credentials')");
  for(const role of roles){
    await input('input[autocomplete=username]',`${role}@example.test`);await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until(`document.body.innerText.includes('Test ${role}')`);
    assert.equal(await evaluate("!![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Team access')"),role==='MD');
    assert.equal(await evaluate("!![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Add a customer')"),['MD','PC','AH'].includes(role));
    await click('Sign out');await until("!!document.querySelector('input[autocomplete=username]')");
    assert.equal(await evaluate('localStorage.length + sessionStorage.length'),0);
    assert.equal(await evaluate('(async()=> (await caches.keys()).length)()'),0);
  }
  for(const identifier of ['9876543210','EMP-01']){await input('input[autocomplete=username]',identifier);await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until("document.body.innerText.includes('Test MD')");await click('Sign out');await until("!!document.querySelector('input[autocomplete=username]')");}
  await input('input[autocomplete=username]','MD');await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until("document.body.innerText.includes('Test MD')");
  await until("document.body.innerText.includes('First Synthetic') && [...document.querySelectorAll('button')].some(x=>x.textContent.trim()==='Load more cases'&&!x.disabled)");await click('Load more cases');await until("document.body.innerText.includes('Second Synthetic')");
  await input('input[type=search]','TWO');await until("!document.body.innerText.includes('First Synthetic') && document.body.innerText.includes('Second Synthetic')");
  await click('Add a customer');await until("document.body.innerText.includes('Create a Process Hub customer')");
  const field=async(label,value)=>evaluate(`(()=>{const lab=[...document.querySelectorAll('label')].find(x=>x.textContent.trim()===${JSON.stringify(label)});const el=lab.querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await field('Customer name','New Synthetic');await field('Mobile number','9999999999');await click('Create customer');await until("document.body.innerText.includes('New Synthetic')");await click('Close');
  await click('Add a customer');await until("document.body.innerText.includes('Import customers from Excel')");
  const workbook=path.join(profile,'synthetic.xlsx');await writeFile(workbook,'synthetic workbook bytes');
  const doc=await call('DOM.getDocument');const fileNode=await call('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'input[type=file]'});await call('DOM.setFileInputFiles',{nodeId:fileNode.nodeId,files:[workbook]});
  await click('Preview workbook');await until("document.body.innerText.includes('Excel Synthetic')");await evaluate('window.confirm=()=>true');await click('Confirm import');await until("document.body.innerText.includes('1 imported; 0 duplicates; 0 invalid.')");
  await click('Customer pipeline');await until("!!document.querySelector('input[type=search]')");await input('input[type=search]','');await until("document.body.innerText.includes('First Synthetic')");
  for(const width of [1440,768,375]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,`horizontal overflow at ${width}`);}
  expire=true;await click('Refresh');await until("document.body.innerText.includes('Session expired')");assert.equal(await evaluate('localStorage.length + sessionStorage.length'),0);assert.equal(await evaluate('(async()=> (await caches.keys()).length)()'),0);
  console.log('Browser smoke passed: synthetic identity, role menus, logout/expiry, storage, keyboard entry, pagination, customer creation, workbook confirmation and viewport overflow.');
} finally {
  socket?.close();if(browser){browser.kill();await Promise.race([new Promise(resolve=>browser.once('exit',resolve)),sleep(3000)]);}
  await vite.close();await new Promise(resolve=>api.close(resolve));
  const resolved=await realpath(profile);const root=await realpath(tmpdir());if(path.dirname(resolved)!==root||!path.basename(resolved).startsWith('process-hub-browser-test-'))throw new Error('Refusing unexpected browser profile cleanup');
  await rm(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
