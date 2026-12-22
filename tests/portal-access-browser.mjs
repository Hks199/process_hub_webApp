// Isolated browser smoke test: the API below is synthetic and never contacts the backend.
import assert from 'node:assert/strict';
import { createServer as httpServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer as viteServer } from 'vite';

const roles=['MD','PC','AH','AE','BH','BE','OH','OE','VDR','DISCOM'];
let syntheticQuery=null;let queryUnread=false;let bankTest=false;let bankVersion=0;let bankUploaded=false;let bankUpdated=false;let rejectBankUpdate=true;
let expire=false; let latestCaseQuery; let customerVerified=false; let assignedAE=false; let documentReviewStatus='PENDING'; let documentReviewRemark='';
const api=httpServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin || 'http://127.0.0.1');res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, X-Workbook-Sha256, X-Process-Hub-Web, X-Process-Hub-Request, Idempotency-Key');res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, OPTIONS');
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
    const search=latestCaseQuery.get('search');const second=cursor||search==='TWO';return send(200,{items:[{_id:second?'case-2':'case-1',status:'ADMIN_REVIEW',customer:{customerName:second?'Second Synthetic':'First Synthetic',customerCode:second?'TWO':'ONE',mobileNumber:'9999999999'}}],nextCursor:second?null:'next',total:search?1:42,stageCounts:[{status:'ADMIN_REVIEW',count:search?1:42}]});
  }
  if(['/cases/vendors','/cases/states','/cases/districts'].includes(route))return send(200,[]);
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
  if(bankTest&&route==='/cases/case-new/bank-loan/vendors')return send(200,[{_id:'vendor-1',name:'Test vendor'}]);
  if(bankTest&&route==='/cases/case-new/documents/DIGITAL_APPROVAL_LETTER_AND_QUOTATION/content'&&req.method==='PUT'){let bytes=0;for await(const chunk of req)bytes+=chunk.length;assert.ok(bytes>0);bankUploaded=true;bankVersion=1;return send(200,{});}
  if(bankTest&&route==='/cases/case-new/transition'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);assert.equal(body.status,'BANK_LOAN_DONE');assert.equal(body.vendorId,'vendor-1');assert.equal(body.expectedVersion,1);assert.equal(bankUploaded,true);if(rejectBankUpdate){rejectBankUpdate=false;return send(400,{error:'Synthetic validation failure'});}bankUpdated=true;bankVersion=2;return send(200,{});}
  if(bankTest&&route==='/cases/case-new/available-actions')return send(200,{caseId:'case-new',version:bankVersion,status:bankUpdated?'BANK_LOAN_DONE':'LOGIN_DONE',availableTransitions:bankUpdated?[]:['BANK_LOAN_DONE'],currentDepartments:['ADMIN'],responsibleRoles:['AE']});
  if(bankTest&&route==='/cases/case-new/documents')return send(200,bankUploaded?[{_id:'approval',documentType:'DIGITAL_APPROVAL_LETTER_AND_QUOTATION',fileName:'Approval.pdf',verificationStatus:'PENDING',source:'S3'}]:[]);
  if(bankTest&&route==='/cases/case-new')return send(200,{_id:'case-new',__v:bankVersion,status:bankUpdated?'BANK_LOAN_DONE':'LOGIN_DONE',customer:{customerName:'Bank Synthetic',customerCode:'BANK',mobileNumber:'9999999999'},documentReadiness:{ready:true,missing:[],unverified:[]},materials:[],history:[],attachments:[],disbursements:[],availableTransitions:bankUpdated?[]:['BANK_LOAN_DONE']});
  if(route==='/cases/case-new/review'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const review=JSON.parse(raw);if(review.documentId){assert.equal(review.documentId,'doc-1');documentReviewStatus=review.decision;documentReviewRemark=review.remark;}else customerVerified=true;return send(200,{});}
  if(route==='/cases/case-new/assign'&&req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;const assignment=JSON.parse(raw);assert.equal(assignment.role,'AE');assert.equal(assignment.userId,'synthetic-user');assignedAE=true;return send(200,{});}
  if(route==='/cases/case-new')return send(200,{_id:'case-new',customerSource:'PROCESS',__v:0,status:'ADMIN_REVIEW',adminReview:{customerVerified},...(assignedAE?{assignedAE:{name:'Synthetic Team Member'}}:{}),customer:{customerName:'New Synthetic',customerCode:'NEW',mobileNumber:'9999999999'},materials:[],history:[{_id:'history-assignment',kind:'ASSIGNMENT',actor:'507f1f77bcf86cd799439011',actorName:'Test AH',actorRole:'AH',at:'2025-01-01T00:00:00.000Z',before:{role:'AE'},after:{role:'AE',userId:'507f1f77bcf86cd799439011',userName:'Synthetic Team Member'}},{_id:'history-review',kind:'REVIEW',actor:null,at:'2025-01-02T00:00:00.000Z',after:{_id:'507f1f77bcf86cd799439011',reviewedBy:'507f1f77bcf86cd799439011',decision:'VERIFIED'}}],attachments:[],disbursements:[],availableTransitions:[]});
  if(route==='/cases/case-new/available-actions')return send(200,{caseId:'case-new',version:0,status:'ADMIN_REVIEW',availableTransitions:[],currentDepartments:['ADMIN'],responsibleRoles:['AH']});
  if(route==='/cases/case-new/documents')return send(200,[{_id:'doc-1',documentType:'PAN',fileName:'pan.pdf',verificationStatus:documentReviewStatus,source:'S3'},{_id:'doc-2',documentType:'ROOF_PHOTO',fileName:'roof.jpg',verificationStatus:'PENDING',source:'LINK'}]);
  if(route==='/cases/case-new/uploads/pending')return send(200,[]);
  if(route==='/imports/customers/jobs/synthetic-import/preview')return send(200,{rows:[{row:2,customer:{customerName:'Archived Synthetic',mobileNumber:'9999999999'},documentTypes:['PAN'],errors:[],status:'IMPORTED'}]});
  if(route==='/imports/customers/jobs/page'){const q=new URL(req.url,'http://localhost').searchParams;const next=q.get('cursor');return send(200,{items:[{_id:next?'older-import':'synthetic-import',status:'COMPLETED',createdAt:'2026-01-01T00:00:00.000Z',imported:next?8:3,duplicate:1,invalid:2}],nextCursor:next?null:'next'});}
  if(route==='/users')return send(200,[{_id:'synthetic-user',name:'Synthetic Team Member',email:'team@example.test',role:'AE',isActive:true}]);
  if(['/settings','/sessions','/master-data'].includes(route))return send(200,[]);
  if(route==='/notifications')return send(200,{items:queryUnread?[{id:'message-2',kind:'query',queryId:'query-test',caseId:'case-1',message:'Customer query: Test issue',createdAt:new Date().toISOString(),read:false}]:[],hasMore:false,unreadCount:queryUnread?1:0});
  if(route==='/dashboard'){const district=new URL(req.url,'http://localhost').searchParams.get('district');return send(200,{total:district==='Raipur'?2:5,pendingFollowUps:1,overdueFollowUps:1,byStatus:[{status:'ADMIN_REVIEW',count:2}],stageAging:[{status:'ADMIN_REVIEW',count:2,averageDays:3,oldestDays:5}],assignedWorkload:[{userId:'one',name:'Test Person',role:'AE',count:2}],financialSummary:{sanctionedPaise:100000,verifiedPaise:50000,pendingPaise:25000,remainingPaise:25000}});}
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
  await input('input[autocomplete=username]','AH');await input('input[autocomplete=current-password]','synthetic-password');await click('Sign in');
  await until("document.body.innerText.includes('Test AH')");await until("document.body.innerText.includes('First Synthetic')");
  await click('Add a customer');await until("!!document.querySelector('#customer-find form') && !document.querySelector('#customer-find button').disabled");
  await input('#customer-find input','existing');await evaluate("document.querySelector('#customer-find form').requestSubmit()");await until("document.body.innerText.includes('Existing Process Customer')");
  await click('Open case');await until("document.querySelectorAll('.portal-access').length===1");
  assert.equal(await evaluate("document.querySelectorAll('.portal-access').length"),1);
  for(const section of ['Workflow & assignments','Documents & photos','Activity','Overview']) {await click(section);assert.equal(await evaluate("document.querySelectorAll('.portal-access').length"),1);}
  await click('Close');await until("!document.querySelector('.portal-access')");
  await click('Add a customer');await until("!!document.querySelector('#customer-find form') && !document.querySelector('#customer-find button').disabled");
  await input('#customer-find input','existing');await evaluate("document.querySelector('#customer-find form').requestSubmit()");await until("document.body.innerText.includes('Existing Process Customer')");
  await click('Open case');await until("document.querySelectorAll('.portal-access').length===1");assert.equal(await evaluate("document.querySelectorAll('.portal-access').length"),1);
  console.log('Customer portal access appears once across section changes and reopening.');
} finally {
  socket?.close();if(browser){browser.kill();await Promise.race([new Promise(resolve=>browser.once('exit',resolve)),sleep(3000)]);}
  await vite.close();await new Promise(resolve=>api.close(resolve));
  const resolved=await realpath(profile);const root=await realpath(tmpdir());if(path.dirname(resolved)!==root||!path.basename(resolved).startsWith('process-hub-browser-test-'))throw new Error('Refusing unexpected browser profile cleanup');
  await rm(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
