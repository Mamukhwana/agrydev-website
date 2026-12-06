// The owner app reads these parameters for editing and previewing a specific page.
const queryKeys = {
  login: [],
  dashboard: ['edit', 'edit_kind', 'edit_slug'],
  site: ['kind', 'page', 'slug'],
};

function entryHtml(origin, route) {
  const destination = origin + '/' + route + '/';
  return `<!doctype html>
<html lang="en-ZA"><head>
<meta name="author" content="Ndivhuwo Mamukhwana">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>AGRYDEV owner workspace</title>
<script>
const destination = new URL(${JSON.stringify(destination)});
const params = new URLSearchParams(location.search);
for (const key of ${JSON.stringify(queryKeys[route])}) {
  if (params.has(key)) destination.searchParams.set(key, params.get(key));
}
location.replace(destination.href);
</script>
<noscript><meta http-equiv="refresh" content="0; url=${destination}"></noscript>
</head><body><a href="${destination}">Continue to the AGRYDEV owner workspace</a></body></html>
`;
}

export function ownerEntryPages(origin) {
  const pages = new Map(Object.keys(queryKeys).map(route => ['/' + route + '/', entryHtml(origin, route)]));
  return {
    name: 'agrydev-owner-entry-pages',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url.split('?')[0].replace(/(?:\/index\.html|\/)?$/, '/');
        const html = pages.get(path);
        if (!html) return next();
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(html);
      });
    },
    generateBundle() {
      for (const [path, html] of pages) {
        this.emitFile({type: 'asset', fileName: path.slice(1) + 'index.html', source: html});
      }
    },
  };
}
