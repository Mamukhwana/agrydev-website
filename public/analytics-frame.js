// Keep the tag and its DOM in the same isolated document as the data layer.
export function startTag(win, id) {
  const doc = win.document;
  win.dataLayer = [];
  win.gtag = function () { win.dataLayer.push(arguments); };
  win.gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied',
  });
  win.gtag('js', new Date());
  let configured = false;
  return {
    view(location, title, referrer) {
      const fields = {page_location: location, page_title: title, page_referrer: referrer};
      if (!configured) {
        // Google's initial page view reads document.location and document.title.
        // Give the empty frame the public route before loading the tag.
        win.history.replaceState(null, '', location);
        doc.title = title;
        win.gtag('set', {...fields, cookie_domain: 'none', allow_google_signals: false, allow_ad_personalization_signals: false});
        win.gtag('config', id, fields);
        const script = doc.createElement('script');
        script.async = true;
        script.referrerPolicy = 'no-referrer';
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
        doc.head.append(script);
        configured = true;
        return;
      }
      win.gtag('set', fields);
      win.gtag('event', 'page_view', {...fields, send_to: id});
    },
    stop() {
      win['ga-disable-' + id] = true;
      win.dataLayer.length = 0;
    },
  };
}

if (typeof window !== 'undefined') window.startAgryAnalytics = id => startTag(window, id);
