// Isolated browser smoke test: the API below is synthetic and never contacts the backend.
import assert from 'node:assert/strict';
import { createServer as httpServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer as viteServer } from 'vite';

const roles=['MD','PC','AH','AE','BH','BE','OH','OE','VDR','DISCOM'];
let syntheticQuery=null;let queryUnread=false;
let expire=false; let latestCaseQuery; let customerVerified=false; let assignedAE=false; let documentReviewStatus='PENDING'; let documentReviewRemark='';
const api=httpServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin || 'http://127.0.0.1');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Workbook-Sha256, X-Process-Hub-Web, X-Process-Hub-Request');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204).end();return;}
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
  const route=new URL(req.url,'http://localhost').pathname.replace('/api/v1','');
  if(route==='/auth/login'){
    let raw='';for await(const chunk of req)raw+=chunk;const input=JSON.parse(raw);
    const identity=String(input.identifier).toUpperCase();const role=identity==='9876543210'||identity==='EMP-01'?'MD':roles.find(r=>identity===r||identity===`${r}@EXAMPLE.TEST`);
    if(!role||input.password!=='synthetic-password')return send(401,{error:'Invalid credentials or account temporarily locked'});
    res.setHeader('Set-Cookie',`process_hub_session=synthetic-${role}; HttpOnly; Path=/api; SameSite=Strict`); return send(200,{user:{id:role,name:`Test ${role}`,role}});
  }
  if(route==='/logout'){res.setHeader('Set-Cookie','process_hub_session=; HttpOnly; Path=/api; Max-Age=0');res.writeHead(204).end();return;}
  if(expire)return send(401,{error:'Session expired'});
  const role=req.headers.cookie?.match(/process_hub_session=synthetic-([A-Z]+)/)?.[1];
  if(!role)return send(401,{error:'Authentication required'});
  if(route==='/me')return send(200,{id:role,name:`Test ${role}`,role});
  if(route==='/cases/page'){
    latestCaseQuery=new URL(req.url,'http://localhost').searchParams;
    const cursor=new URL(req.url,'http://localhost').searchParams.get('cursor');
    return send(200,{items:[{_id:cursor?'case-2':'case-1',status:'ADMIN_REVIEW',customer:{customerName:cursor?'Second Synthetic':'First Synthetic',customerCode:cursor?'TWO':'ONE',mobileNumber:'9999999999'}}],nextCursor:cursor?null:'next'});
  }
  if(['/cases/vendors','/cases/states'].includes(route))return send(200,[]);
  if(route==='/queries/customers')return send(200,{items:[{caseId:'case-1',customer:{customerName:'First Synthetic',customerCode:'ONE'}}],nextCursor:null});
  if(route==='/queries/recipients')return send(200,[{_id:'recipient-1',name:'Bank colleague',role:'BE'}]);
  if(route==='/queries'&&req.method==='GET')return send(200,{items:syntheticQuery?[syntheticQuery]:[],nextCursor:null});
  if(route==='/queries'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);assert.equal(body.caseId,'case-1');assert.equal(body.recipientId,'recipient-1');syntheticQuery={_id:'query-test',caseId:'case-1',customerName:'First Synthetic',customerCode:'ONE',subject:body.subject,creator:'MD',creatorName:'Test MD',creatorRole:'MD',recipient:'recipient-1',recipientName:'Bank colleague',recipientRole:'BE',lastMessage:body.message,lastMessageAt:new Date().toISOString(),messages:[{_id:'message-1',sender:'MD',senderName:'Test MD',senderRole:'MD',text:body.message,createdAt:new Date().toISOString()}]};return send(201,{id:'query-test'});}
  if(route==='/queries/query-test'&&req.method==='GET')return send(200,syntheticQuery);
  if(route==='/queries/query-test/read'&&req.method==='POST'){queryUnread=false;res.writeHead(204).end();return;}
  if(route==='/queries/query-test/replies'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);syntheticQuery.messages.push({_id:'message-2',sender:'MD',senderName:'Test MD',senderRole:'MD',text:body.message,createdAt:new Date().toISOString()});queryUnread=true;return send(201,syntheticQuery);}
  if(route==='/customers'){const q=new URL(req.url,'http://localhost').searchParams.get('q');return send(200,q==='missing'?[]:[{_id:'customer-process',customerName:'Existing Process Customer',customerCode:'PH-TEST',mobileNumber:'9876543210',customerSource:'PROCESS',caseId:'case-new'}]);}
  if(route==='/process-customers'&&req.method==='POST')return send(201,{caseId:'case-new'});
  if(route==='/imports/customers/preview'&&req.method==='POST'){let bytes='';for await(const chunk of req)bytes+=chunk;assert.equal(bytes,'synthetic workbook bytes');return send(200,{sha256:'synthetic-sha',rows:[{row:2,customer:{customerName:'Excel Synthetic',mobileNumber:'9999999999'},documentTypes:['PAN'],errors:[],duplicate:false}]});}
  if(route==='/imports/customers/confirm'&&req.method==='POST'){let bytes='';for await(const chunk of req)bytes+=chunk;assert.equal(bytes,'synthetic workbook bytes');assert.equal(req.headers['x-workbook-sha256'],'synthetic-sha');return send(200,{jobId:'job',imported:1,duplicate:0,invalid:0,results:[{row:2,status:'IMPORTED'}]});}
  if(route==='/cases/case-new/review'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const review=JSON.parse(raw);if(review.documentId){assert.equal(review.documentId,'doc-1');documentReviewStatus=review.decision;documentReviewRemark=review.remark;}else customerVerified=true;return send(200,{});}
  if(route==='/cases/case-new/assign'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const assignment=JSON.parse(raw);assert.equal(assignment.role,'AE');assert.equal(assignment.userId,'synthetic-user');assignedAE=true;return send(200,{});}
  if(route==='/cases/case-new')return send(200,{_id:'case-new',__v:0,status:'ADMIN_REVIEW',adminReview:{customerVerified},...(assignedAE?{assignedAE:{name:'Synthetic Team Member'}}:{}),customer:{customerName:'New Synthetic',customerCode:'NEW',mobileNumber:'9999999999'},materials:[],history:[{_id:'history-assignment',kind:'ASSIGNMENT',actor:'507f1f77bcf86cd799439011',actorName:'Test AH',actorRole:'AH',at:'2025-01-01T00:00:00.000Z',before:{role:'AE'},after:{role:'AE',userId:'507f1f77bcf86cd799439011',userName:'Synthetic Team Member'}},{_id:'history-review',kind:'REVIEW',actor:null,at:'2025-01-02T00:00:00.000Z',after:{_id:'507f1f77bcf86cd799439011',reviewedBy:'507f1f77bcf86cd799439011',decision:'VERIFIED'}}],attachments:[],disbursements:[],availableTransitions:[]});
  if(route==='/cases/case-new/available-actions')return send(200,{caseId:'case-new',version:0,status:'ADMIN_REVIEW',availableTransitions:[],currentDepartments:['ADMIN'],responsibleRoles:['AH']});
  if(route==='/cases/case-new/documents')return send(200,[{_id:'doc-1',documentType:'PAN',fileName:'pan.pdf',verificationStatus:documentReviewStatus,source:'S3'},{_id:'doc-2',documentType:'ROOF_PHOTO',fileName:'roof.jpg',verificationStatus:'PENDING',source:'LINK'}]);
  if(route==='/cases/case-new/uploads/pending')return send(200,[]);
  if(route==='/imports/customers/jobs/synthetic-import/preview')return send(200,{rows:[{row:2,customer:{customerName:'Archived Synthetic',mobileNumber:'9999999999'},documentTypes:['PAN'],errors:[],status:'IMPORTED'}]});
  if(route==='/imports/customers/jobs/page'){const q=new URL(req.url,'http://localhost').searchParams;const next=q.get('cursor');return send(200,{items:[{_id:next?'older-import':'synthetic-import',status:'COMPLETED',createdAt:'2026-01-01T00:00:00.000Z',imported:next?8:3,duplicate:1,invalid:2}],nextCursor:next?null:'next'});}
  if(route==='/users')return send(200,[{_id:'synthetic-user',name:'Synthetic Team Member',email:'team@example.test',role:'AE',isActive:true}]);
  if(['/settings','/sessions','/master-data'].includes(route))return send(200,[]);
  if(route==='/notifications')return send(200,{items:queryUnread?[{id:'message-2',kind:'query',queryId:'query-test',caseId:'case-1',message:'Customer query: Test issue',createdAt:new Date().toISOString(),read:false}]:[],hasMore:false,unreadCount:queryUnread?1:0});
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
  assert.equal(await evaluate("document.querySelector('input[autocomplete=current-password]').type"),'password');
  await input('input[autocomplete=current-password]','visibility-check');
  await evaluate("document.querySelector('button[aria-label=\"Show password\"]').click()");
  assert.equal(await evaluate("document.querySelector('input[autocomplete=current-password]').type"),'text');
  assert.equal(await evaluate("document.querySelector('input[autocomplete=current-password]').value"),'visibility-check');
  await evaluate("document.querySelector('button[aria-label=\"Hide password\"]').click()");
  assert.equal(await evaluate("document.querySelector('input[autocomplete=current-password]').type"),'password');
  await input('input[autocomplete=username]','missing');await input('input[autocomplete=current-password]','wrong');await click('Sign in');await until("document.body.innerText.includes('Invalid credentials')");
  for(const role of roles){
    await input('input[autocomplete=username]',`${role}@example.test`);await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until(`document.body.innerText.includes('Test ${role}')`);
    assert.equal(await evaluate("!![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Team access')"),role==='MD');
    assert.equal(await evaluate("!![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Add a customer')"),['MD','PC','AH'].includes(role));
    await click('Sign out');await until("!!document.querySelector('input[autocomplete=username]')");
    assert.equal(await evaluate('localStorage.length + sessionStorage.length'),0);
    assert.equal(await evaluate('(async()=> (await caches.keys()).length)()'),0);
  }
  await input('input[autocomplete=username]','AH');await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until("document.body.innerText.includes('Test AH')");await click('Add a customer');await until("!!document.querySelector('#customer-find form') && !document.querySelector('#customer-find button').disabled");await input('#customer-find input','existing');await evaluate("document.querySelector('#customer-find form').requestSubmit()");await until("document.body.innerText.includes('Existing Process Customer')");await click('Open case');await until("document.body.innerText.includes('Verify customer details')");await click('Verify customer details');await until("!!document.querySelector('.assignment-fields select')");await evaluate("(()=>{const e=document.querySelectorAll('.assignment-fields select')[1];e.value='synthetic-user';e.dispatchEvent(new Event('change',{bubbles:true}))})()");await click('Assign');await until("document.querySelector('.case-assignment')?.innerText.includes('Synthetic Team Member')");await until("document.querySelectorAll('.case-doc-card').length===2 && !document.querySelector('.case-doc-card .case-doc-actions button:nth-child(2)').disabled");assert.equal(await evaluate("!![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Mark customer details verified')"),false);await input('.case-doc-remark input','Clear scan');await evaluate("document.querySelector('.case-doc-card .case-doc-actions button:nth-child(2)').click()");await until("document.querySelector('.case-doc-badge')?.innerText.toLowerCase()==='verified'");assert.equal(documentReviewRemark,'Clear scan');await until("!document.querySelector('.case-doc-card .case-doc-actions button:nth-child(3)').disabled");await input('.case-doc-remark input','Wrong document');await evaluate("document.querySelector('.case-doc-card .case-doc-actions button:nth-child(3)').click()");await until("document.querySelector('.case-doc-badge')?.innerText.toLowerCase()==='rejected'");assert.equal(documentReviewRemark,'Wrong document');for(const width of [1440,768,375]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await evaluate("document.querySelector('.drawer').scrollWidth <= document.querySelector('.drawer').clientWidth"),true,`document drawer overflow at ${width}`);}await call('Emulation.clearDeviceMetricsOverride');assert.equal(await evaluate("document.querySelector('#case-history').innerText.includes('507f1f77bcf86cd799439011')"),false);assert.equal(await evaluate("document.querySelector('#case-history').innerText.includes('Assigned AE') && document.querySelector('#case-history').innerText.includes('Synthetic Team Member') && document.querySelector('#case-history').innerText.includes('Test AH (AH)')"),true);await click('Close');await click('Sign out');await until("!!document.querySelector('input[autocomplete=username]')");
  for(const identifier of ['9876543210','EMP-01']){await input('input[autocomplete=username]',identifier);await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until("document.body.innerText.includes('Test MD')");await click('Sign out');await until("!!document.querySelector('input[autocomplete=username]')");}
  await input('input[autocomplete=username]','MD');await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');await until("document.body.innerText.includes('Test MD')");
  await call('Page.reload');await sleep(600);await until("document.body.innerText.includes('Test MD') && !!document.querySelector('input[type=search]')");
  await click('Profile');await until("!!document.querySelector('button[aria-label=\"Show current password\"]')");
  for (const label of ['current password','new password']) { const selector=`button[aria-label="Show ${label}"]`; await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`); assert.equal(await evaluate(`document.querySelector(${JSON.stringify('button[aria-label="Hide '+label+'"]')}).parentElement.querySelector('input').type`),'text'); }
  await call('Page.reload');await sleep(600);await until("location.pathname === '/profile' && document.body.innerText.includes('Test MD') && !!document.querySelector('button[aria-label=\"Show current password\"]')");
  await click('Team access');await until("document.body.innerText.includes('Synthetic Team Member')");
  for(const width of [1440,768,375]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'),true,`team page overflow at ${width}`);}await call('Emulation.clearDeviceMetricsOverride');
  await input('input[placeholder="Search name, email or role"]','not-found');await until("document.body.innerText.includes('No accounts match your search.')");await input('input[placeholder="Search name, email or role"]','team@example.test');await until("document.body.innerText.includes('Synthetic Team Member')");await input('input[placeholder="Search name, email or role"]','');
  await evaluate("document.querySelector('button[aria-label=\"Show temporary password\"]').click()");assert.equal(await evaluate("document.querySelector('button[aria-label=\"Hide temporary password\"]').parentElement.querySelector('input').type"),'text');
  await click('Reset password');await until("!!document.querySelector('button[aria-label=\"Show reset password\"]')");await evaluate("document.querySelector('button[aria-label=\"Show reset password\"]').click()");assert.equal(await evaluate("document.querySelector('button[aria-label=\"Hide reset password\"]').parentElement.querySelector('input').type"),'text');await click('Cancel');
  await click('Customer pipeline');
  await until("document.querySelectorAll('.stage-overview .stage-tile').length >= 24");
  assert.equal(await evaluate("document.querySelector('.pipeline-section').compareDocumentPosition(document.querySelector('.cases-stages')) & Node.DOCUMENT_POSITION_FOLLOWING"),4);
  await evaluate("document.querySelector('.stage-overview .stage-tile').click()");assert.equal(await evaluate("document.querySelector('.stage-overview .stage-tile').getAttribute('aria-pressed')"),'true');await evaluate("document.querySelector('.stage-overview .stage-tile').click()");assert.equal(await evaluate("document.querySelector('.stage-overview .stage-tile').getAttribute('aria-pressed')"),'false');
  await until("document.body.innerText.includes('First Synthetic') && [...document.querySelectorAll('button')].some(x=>x.textContent.trim()==='Next page'&&!x.disabled)");await click('Today');await until("document.body.innerText.includes('Showing cases created')");assert.ok(latestCaseQuery.get('from'));assert.equal(latestCaseQuery.get('from'),latestCaseQuery.get('to'));await click('Next page');await until("document.body.innerText.includes('Second Synthetic') && !document.body.innerText.includes('First Synthetic')");assert.ok(latestCaseQuery.get('cursor'));assert.ok(latestCaseQuery.get('from'));await click('Previous page');await until("document.body.innerText.includes('First Synthetic') && !document.body.innerText.includes('Second Synthetic')");await click('Next page');await until("document.body.innerText.includes('Second Synthetic')");
  await input('input[type=search]','TWO');await until("!document.body.innerText.includes('First Synthetic') && document.body.innerText.includes('Second Synthetic')");
  await click('Add a customer');await until("document.body.innerText.includes('Create a Process Hub customer')");for(const width of [1440,768,375]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'),true,`customers page overflow at ${width}`);}await call('Emulation.clearDeviceMetricsOverride');assert.equal(await evaluate("document.querySelector('.customer-documents').open"),false);await evaluate("document.querySelector('.customer-documents summary').click()");assert.equal(await evaluate("document.querySelector('.customer-documents').open"),true);await evaluate("document.querySelector('.customer-documents summary').click()");await until("document.querySelector('.import-table tbody tr')?.innerText.includes('3')");await click('Preview');await until("document.body.innerText.includes('Archived Synthetic')");await click('Close preview');await click('Next page');await until("document.querySelector('.import-table tbody tr')?.innerText.includes('8')");await click('Previous page');await until("document.querySelector('.import-table tbody tr')?.innerText.includes('3')");assert.equal(await evaluate('location.pathname'),'/customers');await evaluate('history.back()');await until("location.pathname === '/cases' && !!document.querySelector('input[type=search]')");await evaluate('history.forward()');await until("location.pathname === '/customers' && document.body.innerText.includes('Create a Process Hub customer')");
  await input('#customer-find input','missing');await evaluate("document.querySelector('#customer-find form').requestSubmit()");await until("document.body.innerText.includes('No customers found.')");
  await input('#customer-find input','9876543210');await evaluate("document.querySelector('#customer-find form').requestSubmit()");await until("document.body.innerText.includes('Existing Process Customer')");await click('Open case');await until("document.body.innerText.includes('New Synthetic')");await click('Close');await click('Add a customer');await until("document.body.innerText.includes('Create a Process Hub customer')");
  const field=async(label,value)=>evaluate(`(()=>{const lab=[...document.querySelectorAll('label')].find(x=>x.textContent.trim()===${JSON.stringify(label)});const el=lab.querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await field('Customer name','New Synthetic');await field('Mobile number','9999999999');await click('Create customer');await until("document.body.innerText.includes('New Synthetic')");await click('Close');
  await click('Add a customer');await until("document.body.innerText.includes('Import customers from Excel')");
  const workbook=path.join(profile,'synthetic.xlsx');await writeFile(workbook,'synthetic workbook bytes');
  const doc=await call('DOM.getDocument');const fileNode=await call('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'input[type=file][accept^=\".xlsx\"]'});await call('DOM.setFileInputFiles',{nodeId:fileNode.nodeId,files:[workbook]});
  await click('Preview workbook');await until("document.body.innerText.includes('Excel Synthetic')");await evaluate('window.confirm=()=>true');await click('Confirm import');await until("document.body.innerText.includes('1 imported; 0 duplicates; 0 invalid.')");
  await click('Customer pipeline');await until("!!document.querySelector('input[type=search]')");await input('input[type=search]','');await until("document.body.innerText.includes('First Synthetic')");
  for(const width of [1440,768,375]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'),true,`horizontal overflow at ${width}`);}
  await click('Customer queries');await until("document.body.innerText.includes('Customer queries') && document.body.innerText.includes('Start a query')");
  for(const width of [1440,768,375]){await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});await sleep(100);assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'),true,`query page overflow at ${width}`);}await call('Emulation.clearDeviceMetricsOverride');
  await click('Start a query');await until("document.body.innerText.includes('Raise a query')");await writeFile('query-preview.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const setSelect=async(label,value)=>evaluate(`(()=>{const e=[...document.querySelectorAll('label')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(label)})).querySelector('select');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await setSelect('Customer','case-1');await setSelect('Send to role','BE');await until("[...document.querySelectorAll('option')].some(o=>o.textContent.includes('Bank colleague'))");await setSelect('Team member','recipient-1');await input('input[placeholder="What is your query about?"]','Test issue');
  await evaluate("(()=>{const e=document.querySelector('textarea[placeholder=\"Share the details your teammate needs\"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Please review');e.dispatchEvent(new Event('input',{bubbles:true}))})()");await click('Send query');await until("document.body.innerText.includes('Please review') && location.search.includes('query-test')");
  await evaluate("(()=>{const e=document.querySelector('textarea[placeholder=\"Write a reply...\"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Checking this');e.dispatchEvent(new Event('input',{bubbles:true}))})()");await click('Send reply');await until("document.body.innerText.includes('Checking this')");
  await click('Notifications');await click('Refresh');await until("document.body.innerText.includes('Customer query: Test issue')");await click('Open query');await until("location.pathname==='/queries' && document.body.innerText.includes('Checking this')");
  await click('Customer pipeline');await until("document.body.innerText.includes('First Synthetic')");
  await click('Master data');await until("document.body.innerText.includes('Material names and units control the values accepted for case materials') && document.body.innerText.includes('Minimum installation photos')");assert.equal(await evaluate("document.body.innerText.includes('Dynamic values') || document.body.innerText.includes('material_names') || document.body.innerText.includes('material_units')"),false);
  await evaluate("history.pushState(null,'','/settings');dispatchEvent(new PopStateEvent('popstate'))");await until("location.pathname==='/master' && document.body.innerText.includes('Minimum installation photos')");
  await click('Customer pipeline');await until("document.body.innerText.includes('First Synthetic')");
  expire=true;await click('Refresh');await until("document.body.innerText.includes('Session expired')");assert.equal(await evaluate('localStorage.length + sessionStorage.length'),0);assert.equal(await evaluate('(async()=> (await caches.keys()).length)()'),0);
  console.log('Browser smoke passed: synthetic identity, role menus, logout/expiry, storage, keyboard entry, pagination, customer creation, workbook confirmation, customer queries, notifications and viewport overflow.');
} finally {
  socket?.close();if(browser){browser.kill();await Promise.race([new Promise(resolve=>browser.once('exit',resolve)),sleep(3000)]);}
  await vite.close();await new Promise(resolve=>api.close(resolve));
  const resolved=await realpath(profile);const root=await realpath(tmpdir());if(path.dirname(resolved)!==root||!path.basename(resolved).startsWith('process-hub-browser-test-'))throw new Error('Refusing unexpected browser profile cleanup');
  await rm(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
