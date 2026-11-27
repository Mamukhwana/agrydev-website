# AGRYDEV website

React and Tailwind implementation of the supplied AGRYDEV content. The Fieldframe design covers Home & Ecosystem, Youth Agri-Culture Camps, Agric Youth Culture Development Summit, and Corporate & ESD.

## Run locally

```sh
npm ci
npm run dev
```

## Build and deploy

```sh
npm run build
```

GitHub Actions builds and deploys `dist` to GitHub Pages on pushes to `main`. The existing Pages URL uses hash routes: `#/home`, `#/camps`, `#/summit`, and `#/corporate`.

## Contact and content

GitHub Pages serves a static site. Application and partnership actions open an accessible contact dialog with the appropriate existing AGRYDEV email link. They do not collect personal information, submit an application, reserve a pass, or generate a receipt. The site’s programme copy, dates, statistics, and contact details are carried over as supplied.

Photo credits and licence links are available above the public footer. The South African photos are illustrative and do not imply an affiliation. The assets are WebP derivatives shown in layout crops. Font and icon licences are in `public/licenses/`.
