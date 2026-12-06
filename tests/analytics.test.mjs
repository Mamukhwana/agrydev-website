import test from 'node:test';
import assert from 'node:assert/strict';
import {analyticsAvailable, createAnalytics} from '../src/analytics.mjs';
import {startTag} from '../public/analytics-frame.js';

const id = 'G-TEST012345';
const origin = 'https://agrydev.co.za';
const top = {};

test('analytics runs only on standalone public pages on the live origin with a stream ID', () => {
  const win = {self: top, top, location: {origin, pathname: '/'}};
  assert.equal(analyticsAvailable(win, id), true);
  assert.equal(analyticsAvailable(win, ''), false);
  assert.equal(analyticsAvailable({...win, top: {}}, id), false);
  for (const pathname of ['/login/', '/dashboard/', '/site/', '/preview/', '/404.html']) {
    assert.equal(analyticsAvailable({...win, location: {origin, pathname}}, id), false);
  }
  assert.equal(analyticsAvailable({...win, location: {origin: 'https://admin.agrydev.co.za', pathname: '/'}}, id), false);
});

test('one tag sends one sanitized view per navigation, including CMS detail changes', () => {
  const scripts = [];
  let initialLocation;
  const frame = {
    history: {replaceState: (_state, _title, url) => { initialLocation = url; }},
    document: {head: {append: node => scripts.push(node)}, createElement: () => ({})},
  };
  frame.startAgryAnalytics = stream => startTag(frame, stream);
  const tracker = createAnalytics(frame, id);
  for (const scope of ['home', 'home', 'camps', 'post:private-slug', 'post:other-slug', 'unknown']) {
    tracker.view(scope);
  }
  const events = frame.dataLayer.filter(command => command[0] === 'event');
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].referrerPolicy, 'no-referrer');
  assert.equal(initialLocation, origin + '/');
  assert.equal(frame.document.title, 'Home & Ecosystem');
  const config = frame.dataLayer.filter(command => command[0] === 'config');
  assert.equal(config.length, 1);
  assert.equal(config[0][2].page_location, initialLocation);
  assert.deepEqual(events.map(event => event[2].page_location), ['/camps/', '/read/', '/read/'].map(path => origin + path));
  assert.equal(events[0][2].page_referrer, origin + '/');
  assert.doesNotMatch(JSON.stringify(frame.dataLayer), /private-slug|other-slug|unknown/);
  tracker.stop();
  assert.equal(frame['ga-disable-' + id], true);
  assert.equal(frame.dataLayer.length, 0);
});
