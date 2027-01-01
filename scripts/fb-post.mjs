#!/usr/bin/env node
/**
 * Free Meta Graph API publisher & scheduler for your own Facebook Page.
 * Zero external dependencies (Node 20+).
 *
 * Env vars (loaded from .env.fb in repo root if present):
 *   FB_PAGE_ID            (default: 61598210101075)
 *   FB_PAGE_ACCESS_TOKEN  (never-expiring Page token)
 *   FB_APP_ID             (only needed for `exchange`)
 *   FB_APP_SECRET         (only needed for `exchange`)
 *
 * Usage:
 *   node scripts/fb-post.mjs exchange --user-token=<SHORT_TOKEN> --app-id=<APP_ID> --app-secret=<APP_SECRET>
 *   node scripts/fb-post.mjs post --text="..." [--image=/path/to.png] [--schedule="2026-12-30T10:00:00+05:30"]
 *   node scripts/fb-post.mjs queue --file=posts.json [--dry-run]
 */

import fs from 'node:fs';
import path from 'node:path';

const API_VERSION = 'v21.0';
const DEFAULT_PAGE_ID = '1452178051321867';
const ENV_FILE = path.resolve(process.cwd(), '.env.fb');

function loadEnvFile() {
  if (!fs.existsSync(ENV_FILE)) return;
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) out[a.slice(2, eq)] = a.slice(eq + 1);
      else out[a.slice(2)] = true;
    } else {
      out._.push(a);
    }
  }
  return out;
}

function toUnixSchedule(raw) {
  if (!raw) return null;
  const ts = /^\d+$/.test(String(raw)) ? Number(raw) : Math.floor(new Date(String(raw)).getTime() / 1000);
  if (!Number.isFinite(ts)) throw new Error(`Invalid --schedule value: ${raw}`);
  const now = Math.floor(Date.now() / 1000);
  const minTs = now + 10 * 60;
  const maxTs = now + 30 * 24 * 60 * 60;
  if (ts < minTs) throw new Error('Scheduled time must be at least 10 minutes in the future.');
  if (ts > maxTs) throw new Error('Meta Graph API allows scheduling up to 30 days ahead.');
  return ts;
}

async function exchangeToken(args) {
  const shortToken = String(args['user-token'] || process.env.FB_USER_TOKEN || '').trim();
  const appId = String(args['app-id'] || process.env.FB_APP_ID || '').trim();
  const appSecret = String(args['app-secret'] || process.env.FB_APP_SECRET || '').trim();
  const pageId = String(args['page-id'] || process.env.FB_PAGE_ID || DEFAULT_PAGE_ID).trim();

  if (!shortToken || !appId || !appSecret) {
    throw new Error('Provide --user-token, --app-id, and --app-secret.');
  }

  const llUrl = new URL(`https://graph.facebook.com/${API_VERSION}/oauth/access_token`);
  llUrl.searchParams.set('grant_type', 'fb_exchange_token');
  llUrl.searchParams.set('client_id', appId);
  llUrl.searchParams.set('client_secret', appSecret);
  llUrl.searchParams.set('fb_exchange_token', shortToken);

  const llRes = await fetch(llUrl);
  const llData = await llRes.json();
  if (!llRes.ok || !llData.access_token) {
    throw new Error(`Long-lived token exchange failed: ${JSON.stringify(llData)}`);
  }

  const pageUrl = new URL(`https://graph.facebook.com/${API_VERSION}/${encodeURIComponent(pageId)}`);
  pageUrl.searchParams.set('fields', 'name,access_token');
  pageUrl.searchParams.set('access_token', llData.access_token);

  const pageRes = await fetch(pageUrl);
  const pageData = await pageRes.json();
  if (!pageRes.ok || !pageData.access_token) {
    throw new Error(`Page token lookup failed: ${JSON.stringify(pageData)}`);
  }

  const lines = [
    `FB_PAGE_ID=${pageId}`,
    `FB_PAGE_ACCESS_TOKEN=${pageData.access_token}`,
  ];
  fs.writeFileSync(ENV_FILE, lines.join('\n') + '\n', { mode: 0o600 });
  console.log(`Saved never-expiring Page Access Token for "${pageData.name}" (${pageId}) to .env.fb`);
}

async function publishOne({ pageId, token, text, imagePath, schedule, link }) {
  const scheduledTs = toUnixSchedule(schedule);

  if (imagePath) {
    const abs = path.resolve(imagePath);
    if (!fs.existsSync(abs)) throw new Error(`Image not found: ${abs}`);
    const bytes = fs.readFileSync(abs);
    const ext = path.extname(abs).toLowerCase();
    const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
    const form = new FormData();
    form.append('source', new Blob([bytes], { type: mime }), path.basename(abs));
    if (text) form.append('caption', text);
    form.append('access_token', token);
    if (scheduledTs) {
      form.append('published', 'false');
      form.append('scheduled_publish_time', String(scheduledTs));
    }
    const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${encodeURIComponent(pageId)}/photos`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Photo post failed: ${JSON.stringify(data)}`);
    return data;
  }

  const body = new URLSearchParams();
  if (text) body.set('message', text);
  if (link) body.set('link', link);
  body.set('access_token', token);
  if (scheduledTs) {
    body.set('published', 'false');
    body.set('scheduled_publish_time', String(scheduledTs));
  }
  const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${encodeURIComponent(pageId)}/feed`, {
    method: 'POST',
    body,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Feed post failed: ${JSON.stringify(data)}`);
  return data;
}

async function main() {
  loadEnvFile();
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (cmd === 'exchange') {
    await exchangeToken(args);
    return;
  }

  const pageId = String(args['page-id'] || process.env.FB_PAGE_ID || DEFAULT_PAGE_ID).trim();
  const token = String(process.env.FB_PAGE_ACCESS_TOKEN || '').trim();

  if (cmd === 'post') {
    if (!token) throw new Error('Missing FB_PAGE_ACCESS_TOKEN (run `exchange` first or set it in .env.fb).');
    const result = await publishOne({
      pageId,
      token,
      text: typeof args.text === 'string' ? args.text : '',
      imagePath: typeof args.image === 'string' ? args.image : '',
      schedule: typeof args.schedule === 'string' ? args.schedule : '',
      link: typeof args.link === 'string' ? args.link : '',
    });
    console.log('Published:', JSON.stringify(result));
    return;
  }

  if (cmd === 'queue') {
    const file = String(args.file || '').trim();
    if (!file || !fs.existsSync(file)) throw new Error('Provide --file=<posts.json>.');
    const items = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(items)) throw new Error('Queue file must be a JSON array.');
    const dryRun = Boolean(args['dry-run']);
    if (!dryRun && !token) throw new Error('Missing FB_PAGE_ACCESS_TOKEN (set it in .env.fb or use --dry-run).');
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const ts = item.schedule ? toUnixSchedule(item.schedule) : null;
      if (dryRun) {
        console.log(`[DRY RUN ${i + 1}/${items.length}] ${ts ? `schedule=${new Date(ts * 1000).toISOString()}` : 'immediate'} image=${item.image || '-'} len=${(item.text || '').length}`);
        continue;
      }
      const res = await publishOne({
        pageId,
        token,
        text: item.text || '',
        imagePath: item.image || '',
        schedule: item.schedule || '',
        link: item.link || '',
      });
      console.log(`[OK ${i + 1}/${items.length}]`, JSON.stringify(res));
    }
    return;
  }

  console.log(`Usage:
  node scripts/fb-post.mjs exchange --user-token=... --app-id=... --app-secret=...
  node scripts/fb-post.mjs post --text="..." [--image=...] [--schedule=ISO]
  node scripts/fb-post.mjs queue --file=posts.json [--dry-run]`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
