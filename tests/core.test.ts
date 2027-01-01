import assert from 'node:assert/strict';
import {
  buildCreateSpreadsheetPayload,
  deserializePharmacyInfoRows,
  deserializeStockRows,
  INFO_TAB,
  serializePharmacyInfoRows,
  serializeStockRows,
  SPREADSHEET_TITLE,
  STOCK_TAB,
} from '../src/googleApi.ts';
import { detectHeaderRow, parseOcrBillLines } from '../src/importers.ts';
import {
  buildPublicPharmacyUrl,
  buildRegistryShards,
  checkStaticRegistryLive,
  extractUsernameFromPath,
  getRegistryShardKey,
  getStatusPermissions,
  isValidUsername,
  lookupRegistryByUsername,
  maskValue,
  normalizeStatus,
  normalizeUsername,
  parseRegistryEntriesFromGviz,
  resolveEntryFromShard,
} from '../src/registry.ts';
import {
  clearLocalDraft,
  hasDraftContent,
  loadLocalDraft,
  saveLocalDraft,
  shouldRestoreDraft,
  type StorageLike,
} from '../src/draft.ts';
import {
  buildGoogleMapsUrl,
  formatFullAddress,
  type PharmacyInfo,
} from '../src/types.ts';
import {
  autoMapHeaders,
  extractSheetId,
  mapCsvRows,
  parsePharmacyInfoFromGviz,
  parseStockFromGviz,
  stripGvizJsonp,
} from '../src/utils.ts';

// 1. Sheet ID extraction
assert.equal(
  extractSheetId('https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0'),
  '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
);
assert.equal(extractSheetId('not-a-sheet'), '');

// 2. gviz JSONP stripping + HTML rejection
const gvizSample = `/*O_o*/\ngoogle.visualization.Query.setResponse({"version":"0.6","table":{"rows":[{"c":[{"v":"pharmacy_name"},{"v":"Test Pharmacy"}]},{"c":[{"v":"pharmacy_type"},{"v":"Hospital"}]}]}});`;
const info = parsePharmacyInfoFromGviz(stripGvizJsonp(gvizSample));
assert.equal(info.pharmacy_name, 'Test Pharmacy');
assert.equal(info.pharmacy_type, 'Hospital');
assert.throws(() => stripGvizJsonp('<!doctype html><html><body>Rate limit</body></html>'));

// 3. Stock parsing from gviz
const stockPayload = stripGvizJsonp(
  `google.visualization.Query.setResponse({"table":{"rows":[
    {"c":[{"v":"Manufacturer"},{"v":"Brand"},{"v":"Generic"},{"v":"PTR"},{"v":"PTC"},{"v":"Stock"}]},
    {"c":[{"v":"Cipla"},{"v":"Crocin"},{"v":"Paracetamol 500"},{"v":15.5},{"v":22.0},{"v":"In Stock (10)"}]}
  ]}});`,
);
const items = parseStockFromGviz(stockPayload);
assert.equal(items.length, 1);
assert.equal(items[0].brand_name, 'Crocin');
assert.equal(items[0].ptr, 15.5);

// 4. Fuzzy CSV header mapping + currency parsing
const mapping = autoMapHeaders(['Company', 'Item Name', 'Salt Composition', 'P.Rate', 'MRP', 'Closing Qty']);
assert.deepEqual(mapping, {
  manufacturer_name: 0,
  brand_name: 1,
  generic_name: 2,
  ptr: 3,
  ptc: 4,
  stock_status: 5,
});
const mapped = mapCsvRows([['Sun Pharma', 'Pantocid', 'Pantoprazole', '₹1,245.50', 'Rs. 155', 'In Stock']], mapping);
assert.equal(mapped[0].ptr, 1245.5);
assert.equal(mapped[0].ptc, 155);

// 5. Spreadsheet schema builder
const payload = buildCreateSpreadsheetPayload();
assert.equal(payload.properties.title, SPREADSHEET_TITLE);
assert.deepEqual(
  payload.sheets.map((s) => s.properties.title),
  [INFO_TAB, STOCK_TAB],
);

// 6. Round-trip Pharmacy_Info serialize/deserialize (including pincode, map coords, licence & Form 20/21 status)
const sampleInfo: PharmacyInfo = {
  pharmacy_name: 'Shree Ram Medicals',
  pharmacy_type: 'Retail',
  license_number: 'UP-VNS-2025-001',
  license_form_type: 'Form 20 & 21',
  license_valid_upto: '2029-12-31',
  licensee_name: 'R. K. Singh',
  store_phone: '9876543210',
  store_hours: 'Mon-Sun 9 AM - 9 PM',
  premises_address: 'Shop 4, Lanka',
  landmark: 'BHU Gate',
  city: 'Varanasi',
  district: 'Varanasi',
  state: 'Uttar Pradesh',
  pincode: '221005',
  latitude: '25.280000',
  longitude: '82.998000',
  pharmacist_name: 'Neha Verma',
  pharmacist_reg_no: 'UPPC-12345',
  pharmacist_valid_upto: '2028-06-30',
  pharmacist_photo_url: 'data:image/webp;base64,AAA',
  form_doc_checked: 'matched',
  form_doc_note: 'Form 20 & 21 matched locally',
  csv_column_map: '{"brand_name":"Item Name","ptc":"MRP"}',
  template_id: 'emerald-counter',
  last_updated: '2026-12-26T00:00:00.000Z',
};
const roundTripInfo = deserializePharmacyInfoRows(serializePharmacyInfoRows(sampleInfo));
assert.deepEqual(roundTripInfo, sampleInfo);
assert.equal(
  formatFullAddress(roundTripInfo),
  'Shop 4, Lanka, Near BHU Gate, Varanasi, Varanasi, Uttar Pradesh - 221005',
);
assert.equal(
  buildGoogleMapsUrl(roundTripInfo),
  'https://www.google.com/maps/search/?api=1&query=25.280000,82.998000',
);
assert.equal(
  buildGoogleMapsUrl({ premises_address: 'Hazratganj', city: 'Lucknow', pincode: '226001' }),
  'https://www.google.com/maps/search/?api=1&query=Hazratganj%2C%20Lucknow%2C%20Uttar%20Pradesh%20-%20226001',
);

// 7. Round-trip Stock_And_Pricing serialize/deserialize
const stockRows = serializeStockRows(mapped).map((r) => r.map(String));
const roundTripStock = deserializeStockRows(stockRows);
assert.equal(roundTripStock.length, 1);
assert.equal(roundTripStock[0].brand_name, 'Pantocid');
assert.equal(roundTripStock[0].ptr, 1245.5);
assert.equal(roundTripStock[0].ptc, 155);

// 8. Auto-detect ERP header row skipping report banner lines
const erpRows = [
  ['JEEVAN JYOTI MEDICAL STORE'],
  ['Stock Summary Report - Dec 2026'],
  [''],
  ['Company', 'Item Name', 'Salt', 'P.Rate', 'MRP', 'Closing Qty'],
  ['Cipla', 'Augmentin 625', 'Amoxycillin', '168.00', '223.50', '48'],
];
assert.equal(detectHeaderRow(erpRows), 3);

// 9. Best-effort OCR bill line parsing
const ocrText = `
TAX INVOICE
Bill No: 12345
Pantocid 40mg Tab 98.50 155.00
Dolo 650 Strip 22.40 33.80
Grand Total 188.80
`;
const ocrItems = parseOcrBillLines(ocrText);
assert.equal(ocrItems.length, 2);
assert.equal(ocrItems[0].ptr, 98.5);
assert.equal(ocrItems[0].ptc, 155);
assert.equal(ocrItems[1].ptc, 33.8);

// 10. Username normalization & validation
assert.equal(normalizeUsername('  Sharma Medical Store!  '), 'sharma-medical-store');
assert.equal(isValidUsername('sharma-medical'), true);
assert.equal(isValidUsername('ab'), false);

// 11. Clean path-based QR URL builder (no ?u= needed, works on root & subpath)
assert.equal(
  buildPublicPharmacyUrl({ username: 'Jyoti Pharma', origin: 'https://upfsda.10xvick.workers.dev', basePath: '/' }),
  'https://upfsda.10xvick.workers.dev/jyoti-pharma',
);
assert.equal(
  buildPublicPharmacyUrl({
    username: 'jyotipharma',
    origin: 'https://10xvick.github.io',
    basePath: '/upfsda-pharmacy-portal/',
  }),
  'https://10xvick.github.io/upfsda-pharmacy-portal/jyotipharma',
);
assert.equal(buildPublicPharmacyUrl({ username: '', origin: 'https://example.com', basePath: '/' }), '');

// 12. Clean path username extraction + status + masking
assert.equal(extractUsernameFromPath('/jyotipharma', '/'), 'jyotipharma');
assert.equal(extractUsernameFromPath('/upfsda-pharmacy-portal/jyotipharma', '/upfsda-pharmacy-portal/'), 'jyotipharma');
assert.equal(extractUsernameFromPath('/upfsda-pharmacy-portal/', '/upfsda-pharmacy-portal/'), null);
assert.equal(normalizeStatus('overdue'), 'overdue');
assert.equal(normalizeStatus('due'), 'overdue');
assert.equal(normalizeStatus('suspended'), 'suspended');
assert.equal(normalizeStatus('reset'), 'reset');
assert.equal(normalizeStatus('delisted'), 'delisted');
assert.equal(normalizeStatus(''), 'active');
assert.equal(maskValue('UP-LKO-2024-11982'), 'UP••••••••82');

// 13. Verify gating permissions for every status level
const activePerms = getStatusPermissions('active');
assert.equal(activePerms.publicVisible, true);
assert.equal(activePerms.blurPhoto, false);
assert.equal(activePerms.maskSensitiveFields, false);
assert.equal(activePerms.canSave, true);
assert.equal(activePerms.requiresReset, false);

const overduePerms = getStatusPermissions('overdue');
assert.equal(overduePerms.publicVisible, true);
assert.equal(overduePerms.blurPhoto, true);
assert.equal(overduePerms.maskSensitiveFields, true);
assert.equal(overduePerms.canSave, false);
assert.equal(overduePerms.requiresReset, false);

const suspendedPerms = getStatusPermissions('suspended');
assert.equal(suspendedPerms.publicVisible, false);
assert.equal(suspendedPerms.canSave, false);
assert.equal(suspendedPerms.requiresReset, false);

const resetPerms = getStatusPermissions('reset');
assert.equal(resetPerms.publicVisible, false);
assert.equal(resetPerms.canSave, false);
assert.equal(resetPerms.requiresReset, true);

const delistedPerms = getStatusPermissions('delisted');
assert.equal(delistedPerms.publicVisible, false);
assert.equal(delistedPerms.canSave, false);
assert.equal(delistedPerms.blurPhoto, true);
assert.equal(delistedPerms.maskSensitiveFields, true);

// 14. Static registry sharding & lookup (zero gviz hits when static mode is on)
assert.equal(getRegistryShardKey('jyotipharma'), 'jy');
assert.equal(getRegistryShardKey('a'), 'a_');
assert.equal(getRegistryShardKey(''), '__');

const registryGviz = stripGvizJsonp(
  `google.visualization.Query.setResponse({"table":{"rows":[
    {"c":[{"v":"username"},{"v":"sheetId"},{"v":"createdAt"},{"v":"status"}]},
    {"c":[{"v":"jyotipharma"},{"v":"1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--ai4"},{"v":"2026-12-25"},{"v":"active"}]},
    {"c":[{"v":"sharma-meds"},{"v":"1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"},{"v":"2026-12-25"},{"v":"overdue"}]},
    {"c":[{"v":"bad"},{"v":""},{"v":"2026-12-25"},{"v":"active"}]},
    {"c":[{"v":"deleted-shop"},{"v":"1XxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"},{"v":"2026-12-25"},{"v":"reset"}]},
    {"c":[{"v":"gone-shop"},{"v":"1YxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"},{"v":"2026-12-25"},{"v":"delisted"}]}
  ]}});`,
);
const parsedEntries = parseRegistryEntriesFromGviz(registryGviz);
assert.equal(parsedEntries.length, 4);
const shards = buildRegistryShards(parsedEntries);
assert.equal(shards.go, undefined, 'Delisted entries must not be exported to static shards');
assert.deepEqual(shards.jy, {
  jyotipharma: { s: '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--ai4' },
});
assert.deepEqual(shards.sh, {
  'sharma-meds': { s: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms', st: 'overdue' },
});
assert.deepEqual(shards.de, {
  'deleted-shop': { s: '1XxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms', st: 'reset' },
});
assert.equal(resolveEntryFromShard(shards.jy, 'jyotipharma')?.status, 'active');
assert.equal(resolveEntryFromShard(shards.sh, 'sharma-meds')?.status, 'overdue');
assert.equal(resolveEntryFromShard(shards.de, 'deleted-shop')?.status, 'reset');
assert.equal(resolveEntryFromShard(shards.jy, 'toString'), null);

const calledUrls: string[] = [];
const mockStaticFetch = (async (input: string | URL | Request) => {
  const url = String(input);
  calledUrls.push(url);
  if (url.includes('/r/jy.json')) {
    return new Response(JSON.stringify(shards.jy), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  // Simulate Cloudflare SPA HTML fallback for prefix with 0 pharmacies
  return new Response('<!doctype html><html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  });
}) as typeof fetch;

const hit = await lookupRegistryByUsername('jyotipharma', 'sheet-id', {
  staticRegistry: true,
  basePath: '/',
  fetchFn: mockStaticFetch,
});
assert.deepEqual(hit, {
  username: 'jyotipharma',
  sheetId: '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--ai4',
  status: 'active',
});
const miss = await lookupRegistryByUsername('zz-nonexistent', 'sheet-id', {
  staticRegistry: true,
  basePath: '/',
  fetchFn: mockStaticFetch,
});
assert.equal(miss, null);
assert.equal(
  calledUrls.some((u) => u.includes('docs.google.com')),
  false,
  'Static registry mode must never fall back to master Google Sheet',
);

// 15. checkStaticRegistryLive verifies matching sheetId and rejects stale/missing shards
assert.equal(
  await checkStaticRegistryLive('jyotipharma', '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--ai4', {
    basePath: '/',
    fetchFn: mockStaticFetch,
  }),
  true,
);
assert.equal(
  await checkStaticRegistryLive('jyotipharma', 'WRONG_SHEET_ID', {
    basePath: '/',
    fetchFn: mockStaticFetch,
  }),
  false,
);
assert.equal(
  await checkStaticRegistryLive('zz-nonexistent', '1S0ZJHUc-umuuL9_pPePpGDKLmaThr4zMnzO118--ai4', {
    basePath: '/',
    fetchFn: mockStaticFetch,
  }),
  false,
);

// 15b. checkStaticRegistryLive falls back to TempIndex on static miss/mismatch and respects delisted
const liveTempCalls: string[] = [];
const mockLiveTempFetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  liveTempCalls.push(url);
  if (url.includes('/r/vi.json')) {
    return new Response(JSON.stringify({ 'stale-user': { s: 'OLD_ID' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (url.includes('/r/st.json')) {
    return new Response(JSON.stringify({ 'stale-user': { s: 'OLD_ID' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (url.includes('/r/ok.json')) {
    return new Response(JSON.stringify({ 'ok-user': { s: 'STATIC_ID' } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (url.includes('TEMP_SHEET_ID') && url.includes('sheet=TempIndex')) {
    return new Response(
      `google.visualization.Query.setResponse({"table":{"rows":[
        {"c":[{"v":"vinod-pharmacy"},{"v":"NEW_VINOD_ID"},{"v":"active"},{"v":"2027-01-01T20:27:58Z"},{"v":1}]},
        {"c":[{"v":"stale-user"},{"v":"NEW_STALE_ID"},{"v":"active"},{"v":"2027-01-01T20:30:00Z"},{"v":2}]},
        {"c":[{"v":"del-user"},{"v":"DEL_ID"},{"v":"active"},{"v":"2027-01-01T20:31:00Z"},{"v":3}]},
        {"c":[{"v":"del-user"},{"v":""},{"v":"delisted"},{"v":"2027-01-01T20:32:00Z"},{"v":4}]}
      ]}});`,
      { status: 200, headers: { 'content-type': 'text/plain' } },
    );
  }
  return new Response('<!doctype html><html></html>', {
    status: 200,
    headers: { 'content-type': 'text/html' },
  });
}) as typeof fetch;

// Static hit returns true without touching TempIndex
assert.equal(
  await checkStaticRegistryLive('ok-user', 'STATIC_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: mockLiveTempFetch,
  }),
  true,
);
assert.equal(liveTempCalls.some((u) => u.includes('TEMP_SHEET_ID')), false);

// Static miss falls back to TempIndex and matches active sheetId
assert.equal(
  await checkStaticRegistryLive('vinod-pharmacy', 'NEW_VINOD_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: mockLiveTempFetch,
  }),
  true,
);
assert.equal(
  await checkStaticRegistryLive('vinod-pharmacy', 'WRONG_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: mockLiveTempFetch,
  }),
  false,
);

// Static sheetId mismatch falls back to TempIndex
assert.equal(
  await checkStaticRegistryLive('stale-user', 'NEW_STALE_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: mockLiveTempFetch,
  }),
  true,
);

// Delisted override in TempIndex returns false
assert.equal(
  await checkStaticRegistryLive('del-user', 'DEL_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: mockLiveTempFetch,
  }),
  false,
);

// Static fetch throwing network error still falls back to TempIndex
assert.equal(
  await checkStaticRegistryLive('vinod-pharmacy', 'NEW_VINOD_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/r/vi.json')) throw new Error('network error');
      return mockLiveTempFetch(input);
    }) as typeof fetch,
  }),
  true,
);

// Missing/error TempIndex returns false cleanly
assert.equal(
  await checkStaticRegistryLive('vinod-pharmacy', 'NEW_VINOD_ID', {
    basePath: '/',
    tempRegistrySheetId: 'TEMP_SHEET_ID',
    fetchFn: (async () => new Response('boom', { status: 500 })) as typeof fetch,
  }),
  false,
);

// Test 16: Local draft persistence, quota fallback, sheet isolation, and timestamp gating
const makeMemoryStorage = (maxBytes = Infinity): StorageLike => {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      if (v.length > maxBytes) throw new Error('QuotaExceededError');
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
};

const emptyDraftInfo: PharmacyInfo = {
  pharmacy_name: '',
  pharmacy_type: 'Hospital',
  license_number: '',
  license_form_type: 'Form 20 & 21',
  license_valid_upto: '',
  licensee_name: '',
  store_phone: '',
  store_hours: '',
  premises_address: '',
  landmark: '',
  city: '',
  district: '',
  state: 'Uttar Pradesh',
  pincode: '',
  latitude: '',
  longitude: '',
  pharmacist_name: '',
  pharmacist_reg_no: '',
  pharmacist_valid_upto: '',
  pharmacist_photo_url: '',
  form_doc_checked: '',
  form_doc_note: '',
  last_updated: '',
};

assert.equal(hasDraftContent(emptyDraftInfo, []), false);
assert.equal(hasDraftContent({ ...emptyDraftInfo, pharmacy_name: 'Shivam Medical' }, []), true);
assert.equal(hasDraftContent(emptyDraftInfo, [{
  manufacturer_name: 'Cipla',
  brand_name: 'Dolo',
  generic_name: 'Paracetamol',
  ptr: 10,
  ptc: 12,
  stock_status: 'In Stock',
}]), true);

const memStorage = makeMemoryStorage();
const saveRes = saveLocalDraft(memStorage, {
  info: { ...emptyDraftInfo, pharmacy_name: 'Shivam Medical', pharmacist_photo_url: 'data:image/jpeg;base64,AAA' },
  stock: [],
  profileStep: 3,
  verifyState: { code: 'AB12CD', status: 'pending' },
  sheetId: 'sheet-abc',
  updatedAt: 2000,
});
assert.deepEqual(saveRes, { saved: true, photoOmitted: false });
const restoredDraft = loadLocalDraft(memStorage, emptyDraftInfo);
assert.ok(restoredDraft);
assert.equal(restoredDraft.info.pharmacy_name, 'Shivam Medical');
assert.equal(restoredDraft.profileStep, 3);
assert.equal(restoredDraft.verifyState?.code, 'AB12CD');
assert.equal(shouldRestoreDraft(restoredDraft, 'sheet-abc', new Date(1000).toISOString()), true);
assert.equal(shouldRestoreDraft(restoredDraft, 'sheet-other', new Date(1000).toISOString()), false);
assert.equal(shouldRestoreDraft(restoredDraft, 'sheet-abc', new Date(5000).toISOString()), false);
clearLocalDraft(memStorage);
assert.equal(loadLocalDraft(memStorage, emptyDraftInfo), null);

// Quota fallback retries without large base64 photo
const tinyStorage = makeMemoryStorage(700);
const quotaRes = saveLocalDraft(tinyStorage, {
  info: {
    ...emptyDraftInfo,
    pharmacy_name: 'Quota Safe Medical',
    pharmacist_photo_url: `data:image/jpeg;base64,${'X'.repeat(900)}`,
  },
  stock: [],
  profileStep: 2,
  verifyState: null,
  sheetId: '',
  updatedAt: 3000,
});
assert.deepEqual(quotaRes, { saved: true, photoOmitted: true });
const slimLoaded = loadLocalDraft(tinyStorage, emptyDraftInfo);
assert.ok(slimLoaded);
assert.equal(slimLoaded.info.pharmacy_name, 'Quota Safe Medical');
assert.equal(slimLoaded.info.pharmacist_photo_url, '');
assert.equal(slimLoaded.photoOmitted, true);

// Test 17: parsePharmacyInfoFromGviz preserves live template_id from owner Sheet
const tplGviz = stripGvizJsonp(
  `google.visualization.Query.setResponse({"table":{"rows":[{"c":[{"v":"pharmacy_name"},{"v":"Template Test"}]},{"c":[{"v":"template_id"},{"v":"indigo-trust"}]}]}});`,
);
assert.equal(parsePharmacyInfoFromGviz(tplGviz).template_id, 'indigo-trust');

// Test 18: lookupRegistryByUsername checks static r/*.json first, then TempIndex Sheet on miss (respecting delisted)
const tempUrls: string[] = [];
const mockTempFetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  tempUrls.push(url);
  if (url.includes('/r/ne.json') || url.includes('/r/de.json')) {
    return new Response('<!doctype html><html></html>', { status: 200, headers: { 'content-type': 'text/html' } });
  }
  if (url.includes('TEMP_SHEET_ID') && url.includes('sheet=TempIndex')) {
    return new Response(
      `google.visualization.Query.setResponse({"table":{"rows":[
        {"c":[{"v":"new-shop"},{"v":"1NewSheetId1234567890"},{"v":"active"},{"v":"2027-01-01T00:00:00Z"},{"v":1}]},
        {"c":[{"v":"del-shop"},{"v":"1OldSheetId1234567890"},{"v":"active"},{"v":"2027-01-01T00:00:00Z"},{"v":2}]},
        {"c":[{"v":"del-shop"},{"v":""},{"v":"delisted"},{"v":"2027-01-01T00:05:00Z"},{"v":3}]}
      ]}});`,
      { status: 200, headers: { 'content-type': 'text/plain' } },
    );
  }
  return new Response('Not found', { status: 404 });
}) as typeof fetch;

const tempHit = await lookupRegistryByUsername('new-shop', '', {
  staticRegistry: true,
  basePath: '/',
  tempRegistrySheetId: 'TEMP_SHEET_ID',
  fetchFn: mockTempFetch,
});
assert.deepEqual(tempHit, { username: 'new-shop', sheetId: '1NewSheetId1234567890', status: 'active' });
const tempDel = await lookupRegistryByUsername('del-shop', '', {
  staticRegistry: true,
  basePath: '/',
  tempRegistrySheetId: 'TEMP_SHEET_ID',
  fetchFn: mockTempFetch,
});
assert.equal(tempDel, null);
assert.equal(
  tempUrls.some((u) => u.includes('/api/registry')),
  false,
  'Public lookup must never call Worker endpoints',
);

console.log('ALL TESTS PASSED (18/18)');
