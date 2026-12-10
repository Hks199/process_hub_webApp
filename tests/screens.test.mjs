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
    const { NotificationList } = await server.ssrLoadModule('/src/features/notifications/NotificationList.tsx');
    const noop = () => {};
    const sidebar = role => renderToStaticMarkup(React.createElement(Sidebar, { logo: '/logo.png', user: { id: '1', name: 'User', role }, tab: 'cases', onNavigate: noop, onLogout: noop }));
    assert.match(sidebar('MD'), /Team access/);
    assert.doesNotMatch(sidebar('AE'), /Team access|Add a customer/);
    const cases = [{ _id: '1', status: 'BANK_LOAN', customer: { customerName: '<script>bad</script>', customerCode: 'C1', mobileNumber: '123' } }];
    const markup = renderToStaticMarkup(React.createElement(CaseList, { dateRange:{from:'',to:''}, onDateRange:noop, states:[], vendors:[], stateFilter:'',vendorFilter:'',showVendorFilter:true,onState:noop,onVendor:noop,total:30,stageCounts:[],onApplyFilters:noop,cases, search: 'C1', stage: 'ALL', page: 0, hasMore: true, busy: false, onSearch: noop, onStage: noop, onRefresh: noop, onPrevious: noop, onNext: noop, onOpen: noop }));
    assert.match(markup, /Search customers/);
    assert.match(markup, /Next page/);
    assert.match(markup, /&lt;script&gt;bad&lt;\/script&gt;/);
    assert.doesNotMatch(markup, /<script>/);
    assert.match(markup, /Clear filters/);
    assert.match(markup, /Workflow overview/);
    const missingCustomer = renderToStaticMarkup(React.createElement(CaseList, { dateRange:{from:'',to:''}, onDateRange:noop, states:[], vendors:[], stateFilter:'',vendorFilter:'',showVendorFilter:true,onState:noop,onVendor:noop,total:30,stageCounts:[],onApplyFilters:noop,cases: [{_id:'2',status:'BANK_LOAN',customer:null}], search:'', stage:'ALL', page:0, hasMore:false, busy:false, onSearch:noop, onStage:noop, onRefresh:noop, onPrevious:noop, onNext:noop, onOpen:noop }));
    assert.match(missingCustomer, /Code unavailable/);

    const notifications = renderToStaticMarkup(React.createElement(NotificationList, { notifications: [], hasMore: true, onRefresh: noop, onOpen: noop }));
    assert.match(notifications, /up to 100 notifications/);
  } finally { await server.close(); }
});
