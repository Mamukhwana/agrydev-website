import {nativePaths, settingsLabels, siteRoot} from './seo.mjs';

const publicPaths = new Set(['/', '/index.html', '/journal/', '/pages/', '/read/',
  ...Object.values(nativePaths).map(path => '/' + path)]);

export function analyticsAvailable(win, id) {
  return /^G-[A-Z0-9]{4,20}$/.test(id || '') && win.self === win.top &&
    win.location.origin + '/' === siteRoot && publicPaths.has(win.location.pathname);
}

// Only these editorial labels and fixed paths can be transmitted. Group query-based
// CMS detail views by type so a query, supplied slug or edited title never reaches GA.
export function analyticsPage(scope) {
  if (Object.hasOwn(nativePaths, scope)) {
    return {page_location: siteRoot + nativePaths[scope], page_title: settingsLabels[scope]};
  }
  if (scope === 'blog') return {page_location: siteRoot + 'journal/', page_title: 'Journal'};
  if (scope === 'pages') return {page_location: siteRoot + 'pages/', page_title: 'More pages'};
  if (scope.startsWith('post:')) return {page_location: siteRoot + 'read/', page_title: 'Journal article'};
  if (scope.startsWith('page:')) return {page_location: siteRoot + 'read/', page_title: 'Website page'};
  if (scope === 'credits') return {page_location: siteRoot + '#/photo-credits', page_title: 'Image attribution'};
  return null;
}

// Run the tag in an empty document. Form elements, outbound links, referring
// URLs and the visible document's query string are absent from the tag's DOM.
export function createAnalytics(frame, id) {
  const doc = frame.document;
  frame.dataLayer = [];
  frame.gtag = function () { frame.dataLayer.push(arguments); };
  frame.gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  });
  frame.gtag('js', new Date());

  let lastLocation = '';
  let lastScope = null;
  let configured = false;
  return {
    view(scope) {
      const page = analyticsPage(scope);
      if (!page || scope === lastScope) return;
      const fields = {...page, page_referrer: lastLocation};
      frame.gtag('set', fields);
      if (!configured) {
        frame.gtag('config', id, {
          ...fields, send_page_view: false, cookie_domain: 'none',
          allow_google_signals: false, allow_ad_personalization_signals: false,
        });
        const script = doc.createElement('script');
        script.async = true;
        script.referrerPolicy = 'no-referrer';
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
        doc.head.append(script);
        configured = true;
      }
      frame.gtag('event', 'page_view', {...fields, send_to: id});
      lastScope = scope;
      lastLocation = page.page_location;
    },
    stop() {
      frame['ga-disable-' + id] = true;
      frame.dataLayer.length = 0;
    },
  };
}

export function clearAnalyticsCookies(doc, id) {
  for (const name of ['_ga', '_ga_' + id.slice(2)]) {
    doc.cookie = name + '=; Path=/; Max-Age=0; Secure; SameSite=Lax';
  }
}
