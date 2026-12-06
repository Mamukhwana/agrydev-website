import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {analyticsAvailable, clearAnalyticsCookies, createAnalytics} from './analytics.mjs';
import './analytics.css';

const id = import.meta.env.VITE_AGRY_GA4_MEASUREMENT_ID;
const preferenceKey = 'agrydev.analytics.preference.v1';

function storedChoice() {
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch { return null; }
}

export default function AnalyticsPreferences({scope,privacyHref}) {
  if (!analyticsAvailable(window, id)) return null;
  return <PublicPreferences scope={scope} privacyHref={privacyHref} />;
}

function PublicPreferences({scope,privacyHref}) {
  const [choice, setChoice] = useState(storedChoice);
  const [editing, setEditing] = useState(false);
  const tracker = useRef(null);
  const settingsButton = useRef(null);
  const panelHeading = useRef(null);
  const open = !choice || editing;

  function stop() {
    tracker.current?.stop();
    tracker.current = null;
    clearAnalyticsCookies(document, id);
  }

  function choose(next) {
    if (next === 'denied') stop();
    try { localStorage.setItem(preferenceKey, next); } catch { /* Use this visit's choice. */ }
    setChoice(next);
    setEditing(false);
    if (editing) settingsButton.current?.focus({preventScroll: true});
  }

  useEffect(() => {
    if (storedChoice() === 'denied') clearAnalyticsCookies(document, id);
    function sync() {
      const next = storedChoice();
      if (next !== 'granted') stop();
      setChoice(next);
      setEditing(false);
    }
    function storage(event) {
      if (event.key === null || event.key === preferenceKey) sync();
    }
    function restored(event) {
      if (event.persisted) sync();
    }
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', restored);
    return () => {
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', restored);
      tracker.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (choice === 'granted') tracker.current?.view(scope);
  }, [scope, choice]);

  useEffect(() => {
    if (editing) panelHeading.current?.focus({preventScroll: true});
  }, [editing]);

  return <>
    <button type="button" ref={settingsButton} className="studio-route agry-analytics-trigger"
      aria-expanded={open} aria-controls={open ? 'agry-analytics-panel' : undefined}
      onClick={() => setEditing(true)}>Analytics settings</button>
    {open && createPortal(
      <section id="agry-analytics-panel" className="agry-analytics-panel" aria-labelledby="agry-analytics-heading">
        <h2 id="agry-analytics-heading" tabIndex={-1} ref={panelHeading}>Website analytics</h2>
        <p>May we use Google Analytics cookies to count visits to our public pages? You can change your choice in the footer. <a href={privacyHref}>Privacy Policy</a></p>
        {editing && choice && <p>Analytics are currently {choice === 'granted' ? 'on' : 'off'}.</p>}
        <div className="agry-analytics-actions">
          <button type="button" onClick={() => choose('denied')}>Decline</button>
          <button type="button" onClick={() => choose('granted')}>Allow analytics</button>
        </div>
      </section>, document.body)}
    {choice === 'granted' && <iframe hidden title="Website analytics" referrerPolicy="no-referrer"
      src="/analytics-frame.html" onLoad={event => {
        const frame = event.currentTarget.contentWindow;
        if (typeof frame.startAgryAnalytics !== 'function') return;
        tracker.current = createAnalytics(frame, id);
        tracker.current.view(scope);
      }} />}
  </>;
}
