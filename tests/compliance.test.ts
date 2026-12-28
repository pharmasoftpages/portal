import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createWorker } from 'tesseract.js';
import {
  buildAutoSlug,
  buildContactLinks,
  checkDocumentTextConsistency,
  hashComplianceId,
  normalizeComplianceId,
} from '../src/compliance.ts';

// 1. Unit tests for compliance helpers
assert.equal(normalizeComplianceId(' up-lko / 2026-99001 '), 'UPLKO202699001');
const h1 = await hashComplianceId('UP-LKO-2026-99001');
const h2 = await hashComplianceId('uplko/2026 99001');
assert.equal(h1, h2);
assert.match(h1, /^[a-f0-9]{64}$/);
assert.equal(await hashComplianceId('   '), '');
assert.equal(buildAutoSlug('1AbCdEfGhIjKlMnOp'), 'p-1abcdefghi');
const links = buildContactLinks('9876543210', 'support@example.com', 'Help');
assert.equal(links.whatsappUrl, 'https://wa.me/919876543210?text=Help');
assert.equal(links.emailUrl, 'mailto:support@example.com?subject=Help');

// 2. Real OCR end-to-end tests against generated SAMPLE Form 20, Form 21, and Pharmacist Certificate
const fixturesDir = path.resolve(process.cwd(), 'tests/fixtures');
const form20Path = path.join(fixturesDir, 'sample-form-20.png');
const form21Path = path.join(fixturesDir, 'sample-form-21.png');
const certPath = path.join(fixturesDir, 'sample-pharmacist-cert.png');
assert.ok(fs.existsSync(form20Path), 'Missing sample-form-20.png');
assert.ok(fs.existsSync(form21Path), 'Missing sample-form-21.png');
assert.ok(fs.existsSync(certPath), 'Missing sample-pharmacist-cert.png');

const worker = await createWorker('eng');
try {
  const f20 = await worker.recognize(form20Path);
  const f20Check = checkDocumentTextConsistency({
    ocrText: f20.data.text,
    licenseNumber: 'UP-LKO-2026-99001',
    pharmacistRegNo: 'UPPC-77881',
    pharmacyName: 'Sharma Test Medical Store',
  });
  assert.equal(f20Check.matched, true, `Form 20 OCR mismatch: ${JSON.stringify(f20Check)} | text=${f20.data.text}`);
  assert.ok(f20Check.extractedTokens.formTypes.includes('Form 20'));

  const f20Fake = checkDocumentTextConsistency({
    ocrText: f20.data.text,
    licenseNumber: 'UP-XXX-9999-00000',
    pharmacistRegNo: 'UPPC-77881',
    pharmacyName: 'Sharma Test Medical Store',
  });
  assert.equal(f20Fake.matched, false);
  assert.equal(f20Fake.checks.licenseFound, false);

  const f21 = await worker.recognize(form21Path);
  const f21Check = checkDocumentTextConsistency({
    ocrText: f21.data.text,
    licenseNumber: 'UP-LKO-2026-99001',
    pharmacyName: 'Sharma Test Medical Store',
  });
  assert.equal(f21Check.matched, true, `Form 21 OCR mismatch: ${JSON.stringify(f21Check)}`);
  assert.ok(f21Check.extractedTokens.formTypes.includes('Form 21'));

  const cert = await worker.recognize(certPath);
  const certCheck = checkDocumentTextConsistency({
    ocrText: cert.data.text,
    pharmacistRegNo: 'UPPC-77881',
  });
  assert.equal(certCheck.matched, true, `Cert OCR mismatch: ${JSON.stringify(certCheck)} | text=${cert.data.text}`);
} finally {
  await worker.terminate();
}

// 3. Execute actual registry/Code.gs inside Node VM with mocked Apps Script APIs
function createGasSandbox() {
  const sheets = new Map<string, any[][]>();
  const emails: Array<{ to: string; subject: string; body: string }> = [];
  const props = new Map<string, string>([['ADMIN_EMAIL', 'admin@example.com']]);
  const tokenIdentities = new Map<string, { sub: string; email: string }>([
    ['tok-owner-1', { sub: 'google-sub-1', email: 'owner1@example.com' }],
    ['tok-owner-2', { sub: 'google-sub-2', email: 'owner2@example.com' }],
  ]);

  function makeSheet(name: string) {
    if (!sheets.has(name)) sheets.set(name, []);
    const getRows = () => sheets.get(name)!;
    return {
      getName: () => name,
      setName: (n: string) => {
        const data = getRows();
        sheets.delete(name);
        sheets.set(n, data);
        name = n;
      },
      getLastRow: () => getRows().length,
      getMaxRows: () => Math.max(getRows().length, 100),
      appendRow: (row: any[]) => {
        getRows().push([...row]);
      },
      getDataRange: () => ({
        getValues: () => getRows().map((r) => [...r]),
      }),
      getRange: (row: number, col: number, numRows = 1, numCols = 1) => ({
        getValue: () => getRows()[row - 1]?.[col - 1] ?? '',
        setValue: (v: any) => {
          while (getRows().length < row) getRows().push([]);
          getRows()[row - 1][col - 1] = v;
        },
        getValues: () => {
          const out: any[][] = [];
          for (let r = 0; r < numRows; r++) {
            const line: any[] = [];
            for (let c = 0; c < numCols; c++) {
              line.push(getRows()[row - 1 + r]?.[col - 1 + c] ?? '');
            }
            out.push(line);
          }
          return out;
        },
        setValues: (vals: any[][]) => {
          for (let r = 0; r < vals.length; r++) {
            while (getRows().length < row + r) getRows().push([]);
            for (let c = 0; c < vals[r].length; c++) {
              getRows()[row - 1 + r][col - 1 + c] = vals[r][c];
            }
          }
        },
      }),
    };
  }

  const ss = {
    getSheetByName: (n: string) => (sheets.has(n) ? makeSheet(n) : null),
    getSheets: () => [makeSheet('Sheet1')],
    insertSheet: (n: string) => makeSheet(n),
  };

  const sandbox: any = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => true,
        waitLock: () => true,
        releaseLock: () => {},
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => props.get(k) ?? null,
        setProperty: (k: string, v: string) => props.set(k, v),
        deleteProperty: (k: string) => props.delete(k),
      }),
    },
    ScriptApp: {
      getProjectTriggers: () => [],
      newTrigger: () => ({ timeBased: () => ({ after: () => ({ create: () => {} }) }) }),
      deleteTrigger: () => {},
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      computeDigest: (_alg: string, input: string) => {
        const buf = crypto.createHash('sha256').update(input, 'utf8').digest();
        return Array.from(buf);
      },
    },
    MailApp: {
      getRemainingDailyQuota: () => 100,
      sendEmail: (msg: { to: string; subject: string; body: string }) => {
        emails.push(msg);
      },
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (txt: string) => ({
        setMimeType: () => ({ text: txt }),
      }),
    },
    UrlFetchApp: {
      fetch: (url: string, opts: any) => {
        const auth = String(opts?.headers?.Authorization || '').replace(/^Bearer\s+/, '');
        if (url.includes('openidconnect.googleapis.com')) {
          const id = tokenIdentities.get(auth);
          return {
            getResponseCode: () => (id ? 200 : 401),
            getContentText: () => JSON.stringify(id ?? {}),
          };
        }
        if (url.includes('googleapis.com/drive/v3/files/')) {
          const m = url.match(/files\/([^?]+)/);
          const id = decodeURIComponent(m?.[1] ?? '');
          return {
            getResponseCode: () => (tokenIdentities.has(auth) ? 200 : 403),
            getContentText: () =>
              JSON.stringify({
                id,
                name: 'UPFSDA_Pharmacy_Portal',
                trashed: false,
                capabilities: { canEdit: true },
              }),
          };
        }
        return { getResponseCode: () => 204, getContentText: () => '' };
      },
    },
  };

  const code = fs.readFileSync(path.resolve(process.cwd(), 'registry/Code.gs'), 'utf8');
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  const post = (payload: Record<string, unknown>) => {
    const out = sandbox.doPost({ postData: { contents: JSON.stringify(payload) } });
    return JSON.parse(out.text);
  };

  return { post, sheets, emails };
}

const gas = createGasSandbox();
const licHash = await hashComplianceId('UP-LKO-2026-99001');
const pharmHash = await hashComplianceId('UPPC-77881');
const otherPharmHash = await hashComplianceId('UPPC-11223');

// 3a. Owner 1 tries to spoof verificationState: 'verified' + claim vanity slug
const reg1 = gas.post({
  username: 'sharma-medical',
  sheetId: 'SHEET_OWNER_ONE_123456789',
  accessToken: 'tok-owner-1',
  licenseHash: licHash,
  pharmacistRegHash: pharmHash,
  verificationState: 'verified', // spoof attempt
});
assert.equal(reg1.ok, true);
assert.equal(reg1.verificationState, 'unverified');
assert.ok(reg1.username.startsWith('p-'), `Expected auto-slug for unverified, got ${reg1.username}`);

// 3b. Owner 2 tries to clone Owner 1's license -> BLOCKED + logged in Disputes + admin emailed
const dupLic = gas.post({
  username: 'fake-sharma',
  sheetId: 'SHEET_OWNER_TWO_987654321',
  accessToken: 'tok-owner-2',
  licenseHash: licHash,
  pharmacistRegHash: otherPharmHash,
});
assert.equal(dupLic.ok, false);
assert.equal(dupLic.duplicateCollision, true);
assert.equal(dupLic.error.includes('owner1@example.com'), false); // zero leak
const disputes = gas.sheets.get('Disputes') ?? [];
assert.equal(disputes.length, 2); // header + 1 collision
assert.equal(disputes[1][1], 'duplicate_collision');

// 3c. Owner 2 tries to reuse Owner 1's pharmacist reg no. -> BLOCKED + logged
const dupPharm = gas.post({
  username: 'other-store',
  sheetId: 'SHEET_OWNER_TWO_987654321',
  accessToken: 'tok-owner-2',
  licenseHash: await hashComplianceId('UP-LKO-2026-55555'),
  pharmacistRegHash: pharmHash,
});
assert.equal(dupPharm.ok, false);
assert.equal(dupPharm.duplicateCollision, true);
assert.equal((gas.sheets.get('Disputes') ?? []).length, 3);

// 3d. Same Owner 1 CAN auto-reclaim with a new sheetId
const reclaim = gas.post({
  username: reg1.username,
  sheetId: 'SHEET_OWNER_ONE_REPLACEMENT',
  accessToken: 'tok-owner-1',
  licenseHash: licHash,
  pharmacistRegHash: pharmHash,
});
assert.equal(reclaim.ok, true);
assert.equal(reclaim.reclaimed, true);

// 3e. Admin flips Owner 1 to 'verified' in Registry Sheet -> custom vanity slug unlocks!
const regRows = gas.sheets.get('Registry')!;
regRows[1][8] = 'verified';
const upgrade = gas.post({
  username: 'sharma-medical',
  sheetId: 'SHEET_OWNER_ONE_REPLACEMENT',
  accessToken: 'tok-owner-1',
});
assert.equal(upgrade.ok, true);
assert.equal(upgrade.username, 'sharma-medical');
assert.equal(upgrade.verificationState, 'verified');

// 3f. Public user files a dispute -> logged cleanly in Disputes tab
const dispute = gas.post({
  action: 'dispute',
  reason: 'Using my license',
  username: 'sharma-medical',
  sheetId: 'SHEET_OWNER_ONE_REPLACEMENT',
  licenseNumber: 'UP-LKO-2026-99001',
  reporterContact: '9876543210',
  note: 'This is my shop license.',
});
assert.equal(dispute.ok, true);
assert.equal((gas.sheets.get('Disputes') ?? []).length, 4);
assert.ok(gas.emails.some((e) => e.subject.includes('[Dispute]')));

console.log('ALL COMPLIANCE, OCR (FORM 20/21 + CERT), AND CODE.GS VM TESTS PASSED.');
