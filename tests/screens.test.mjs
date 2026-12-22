import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('role navigation, loaded-case search and limited notification copy render safely', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { Sidebar } = await server.ssrLoadModule('/src/components/Sidebar.tsx');
    const { CaseList } = await server.ssrLoadModule('/src/features/cases/CaseList.tsx');
    const { DocumentList } = await server.ssrLoadModule('/src/features/cases/DocumentList.tsx');
    const { ActivityHistory } = await server.ssrLoadModule('/src/features/cases/ActivityHistory.tsx');
    const { NotificationList } = await server.ssrLoadModule('/src/features/notifications/NotificationList.tsx');
    const noop = () => {};
    const sidebar = role => renderToStaticMarkup(React.createElement(Sidebar, { logo: '/logo.png', user: { id: '1', name: 'User', role }, tab: 'cases', onNavigate: noop, onLogout: noop }));
    assert.match(sidebar('MD'), /Team access/);
    assert.doesNotMatch(sidebar('AE'), /Team access|Add a customer/);
    const cases = [{ _id: '1', status: 'BANK_LOAN', customer: { customerName: '<script>bad</script>', customerCode: 'C1', mobileNumber: '123' } }];
    const markup = renderToStaticMarkup(React.createElement(CaseList, { dateRange:{from:'',to:''}, onDateRange:noop, states:[], districts:['Raipur'], districtFilter:'Raipur',onDistrict:noop, vendors:[], stateFilter:'',vendorFilter:'',showVendorFilter:true,onState:noop,onVendor:noop,total:30,stageCounts:[],onApplyFilters:noop,cases, search: 'C1', stage: 'ALL', page: 0, hasMore: true, busy: false, onSearch: noop, onStage: noop, onRefresh: noop, onPrevious: noop, onNext: noop, onOpen: noop }));
    assert.match(markup, /Search customers/);
    assert.match(markup, /Customer district/);
    assert.match(markup, /<option value="Raipur" selected="">Raipur<\/option>/);
    const {casePageQuery}=await server.ssrLoadModule('/src/features/cases/dateFilter.ts');
    const query=new URLSearchParams(casePageQuery({from:'',to:''},'cursor','vendor','Chhattisgarh','name','ADMIN_REVIEW','Raipur'));
    assert.equal(query.get('district'),'Raipur');
    assert.equal(query.get('state'),'Chhattisgarh');
    assert.equal(query.get('cursor'),'cursor');
    assert.match(markup, /Next page/);
    assert.match(markup, /&lt;script&gt;bad&lt;\/script&gt;/);
    assert.doesNotMatch(markup, /<script>/);
    assert.match(markup, /Clear filters/);
    assert.match(markup, /Workflow overview/);
    const scoped = renderToStaticMarkup(React.createElement(CaseList, { dateRange:{from:'',to:''}, onDateRange:noop, states:[], districts:[], districtFilter:'',onDistrict:noop, vendors:[], stateFilter:'',vendorFilter:'',showVendorFilter:true,onState:noop,onVendor:noop,visibleStages:['ADMIN_REVIEW','DCR_DONE'],overviewStages:['DCR_DONE'],total:8,stageCounts:[{status:'ADMIN_REVIEW',count:5},{status:'DCR_DONE',count:3}],onApplyFilters:noop,cases:[],search:'',stage:'ALL',page:0,hasMore:false,busy:false,onSearch:noop,onStage:noop,onRefresh:noop,onPrevious:noop,onNext:noop,onOpen:noop }));
    assert.match(scoped, /<option value="ADMIN_REVIEW">Admin Review<\/option>/);
    const overview = scoped.slice(scoped.indexOf('aria-label="Workflow stages across matching cases"'));
    assert.match(overview, /Dcr Done/);
    assert.doesNotMatch(overview, /Admin Review/);
    const missingCustomer = renderToStaticMarkup(React.createElement(CaseList, { dateRange:{from:'',to:''}, onDateRange:noop, states:[], districts:[], districtFilter:'',onDistrict:noop, vendors:[], stateFilter:'',vendorFilter:'',showVendorFilter:true,onState:noop,onVendor:noop,total:30,stageCounts:[],onApplyFilters:noop,cases: [{_id:'2',status:'BANK_LOAN',customer:null}], search:'', stage:'ALL', page:0, hasMore:false, busy:false, onSearch:noop, onStage:noop, onRefresh:noop, onPrevious:noop, onNext:noop, onOpen:noop }));
    assert.match(missingCustomer, /Code unavailable/);

    const docs=[{_id:'a',documentType:'PAN',verificationStatus:'PENDING'},{_id:'b',documentType:'AADHAAR_FRONT',verificationStatus:'REJECTED'},{_id:'c',documentType:'VENDOR_QUOTATION',verificationStatus:'PENDING'},{_id:'d',documentType:'PPA_AGREEMENT',verificationStatus:'PENDING'}];
    const docPanel=(canReview,canReviewBankApproval)=>renderToStaticMarkup(React.createElement(DocumentList,{documents:docs,attachments:[],canViewDocuments:true,canReview,canReviewBankApproval,busy:false,onOpenDocument:noop,onDownloadPpa:noop,onReview:noop,onVerifyAll:noop,onOpenAttachment:noop}));
    assert.match(docPanel(true,false),/Verify all pending \(1\)/);
    assert.match(docPanel(false,true),/Verify all pending \(1\)/);
    assert.doesNotMatch(docPanel(false,false),/Verify all pending/);
    const entries=[{_id:'a',kind:'STATUS',fromStatus:'ADMIN_REVIEW',toStatus:'NAME_CHANGE',at:'2026-01-01T00:00:00Z',actorRole:'AE',remark:'Name request'}, {_id:'b',kind:'STATUS',fromStatus:'SEND_TO_VENDOR',toStatus:'MATERIAL_DISPATCHED',at:'2026-01-02T00:00:00Z',actorRole:'VDR',remark:'Vendor dispatch'}];
    const bankHistory=renderToStaticMarkup(React.createElement(ActivityHistory,{history:entries,role:'BH',stages:['NAME_CHANGE']}));
    assert.match(bankHistory,/Name request/);
    assert.doesNotMatch(bankHistory,/Vendor dispatch/);
    const directorHistory=renderToStaticMarkup(React.createElement(ActivityHistory,{history:entries,role:'MD',stages:[]}));
    assert.match(directorHistory,/Vendor dispatch/);

    const notifications = renderToStaticMarkup(React.createElement(NotificationList, { notifications: [], hasMore: true, onRefresh: noop, onOpen: noop }));
    assert.match(notifications, /up to 100 notifications/);
  } finally { await server.close(); }
});
