import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const source = await readFile(new URL('../src/admin/session-storage.mjs', import.meta.url), 'utf8');
const profile = await mkdtemp(join(tmpdir(), 'agrydev-session-storage-'));
const origin = 'https://workspace.example.invalid';
let browser;

async function startBrowser() {
  browser = await chromium.launchPersistentContext(profile, {channel: 'chrome', headless: true});
  await browser.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/session-storage.mjs') return route.fulfill({contentType: 'text/javascript', body: source});
    return route.fulfill({contentType: 'text/html', body: '<!doctype html><title>Storage fixture</title>'});
  });
}

async function openTab() {
  const tab = await browser.newPage();
  await tab.goto(origin);
  await tab.evaluate(async () => {
    const {createSessionStorage} = await import('/session-storage.mjs');
    window.sessionStore = createSessionStorage();
  });
  return tab;
}

// Stop one write between reserving the slot and committing its ciphertext.
async function pauseWrite(tab) {
  await tab.evaluate(async () => {
    const encrypt = crypto.subtle.encrypt.bind(crypto.subtle);
    let paused;
    const started = new Promise(resolve => { paused = resolve; });
    crypto.subtle.encrypt = async (...args) => {
      paused();
      await new Promise(resolve => { window.releaseWrite = resolve; });
      return encrypt(...args);
    };
    window.pendingWrite = window.sessionStore.setItem('auth', 'obsolete');
    await started;
  });
}

try {
  await startBrowser();
  const first = await openTab();
  const second = await openTab();
  await Promise.all([
    first.evaluate(() => window.sessionStore.setItem('auth', 'synthetic-session')),
    second.evaluate(() => window.sessionStore.setItem('pkce', 'synthetic-pkce')),
  ]);
  assert.equal(await second.evaluate(() => window.sessionStore.getItem('auth')), 'synthetic-session');
  assert.equal(await first.evaluate(() => window.sessionStore.getItem('pkce')), 'synthetic-pkce');
  const stored = await first.evaluate(async () => {
    const db = await new Promise(resolve => {
      const r = indexedDB.open('agrydev-workspace-session-v1');
      r.onsuccess = () => resolve(r.result);
    });
    try {
      const {record} = await new Promise(resolve => {
        const r = db.transaction('session').objectStore('session').get('auth');
        r.onsuccess = () => resolve(r.result);
      });
      return {
        extractable: record.key.extractable, algorithm: record.key.algorithm.name,
        ciphertext: new TextDecoder().decode(record.ciphertext),
        localStorageLength: localStorage.length, sessionStorageLength: sessionStorage.length,
      };
    } finally { db.close(); }
  });
  assert.equal(stored.extractable, false);
  assert.equal(stored.algorithm, 'AES-GCM');
  assert.ok(!stored.ciphertext.includes('synthetic-session'));
  assert.equal(stored.localStorageLength + stored.sessionStorageLength, 0);
  await browser.close();

  await startBrowser();
  const reopened = await openTab();
  const other = await openTab();
  assert.equal(await reopened.evaluate(() => window.sessionStore.getItem('auth')), 'synthetic-session');
  await reopened.evaluate(() => window.sessionStore.removeItem('pkce'));
  assert.equal(await other.evaluate(() => window.sessionStore.getItem('pkce')), null);
  assert.equal(await other.evaluate(() => window.sessionStore.getItem('auth')), 'synthetic-session');

  await pauseWrite(reopened);
  await other.evaluate(() => window.sessionStore.setItem('auth', 'new-session'));
  await reopened.evaluate(() => { window.releaseWrite(); return window.pendingWrite; });
  assert.equal(await reopened.evaluate(() => window.sessionStore.getItem('auth')), 'new-session');

  const failed = await openTab();
  await failed.evaluate(() => { crypto.subtle.encrypt = async () => { throw new Error('Transient test failure'); }; });
  await assert.rejects(failed.evaluate(() => window.sessionStore.setItem('auth', 'never-written')), /Transient test failure/);
  assert.equal(await other.evaluate(() => window.sessionStore.getItem('auth')), 'new-session');

  const late = await openTab();
  await pauseWrite(late);
  await other.evaluate(() => window.sessionStore.clear());
  await late.evaluate(() => { window.releaseWrite(); return window.pendingWrite; });
  assert.equal(await reopened.evaluate(() => window.sessionStore.getItem('auth')), null);
  await browser.close();

  await startBrowser();
  const signedOut = await openTab();
  assert.equal(await signedOut.evaluate(() => window.sessionStore.getItem('auth')), null);
  console.log('Session storage passed persistent browser restart, encryption, cross-tab rotation, transient failure, and sign-out checks.');
} finally {
  await browser?.close();
  await rm(profile, {recursive: true, force: true});
}
