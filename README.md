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

## Google Analytics

Use the GA4 Web stream for `https://agrydev.co.za`. Switch off Enhanced measurement in its stream settings to keep automatic history, form, search and outbound-link tracking disabled. Set the GitHub Actions repository variable `AGRY_GA4_MEASUREMENT_ID` to the public `G-…` stream ID and deploy. An empty ID leaves analytics disabled.

Visitors can allow or decline analytics and change their choice through **Analytics settings** in the footer. After consent the site sends page views with fixed editorial titles and addresses. CMS detail views are grouped under `/read/`. The owner dashboard and editor previews are excluded.

## Contact and content

GitHub Pages serves a static site. Application and partnership actions open an accessible contact dialog with the appropriate existing AGRYDEV email link. They do not collect personal information, submit an application, reserve a pass, or generate a receipt. The site’s programme copy, dates, statistics, and contact details are carried over as supplied.

The Terms and Conditions page links to the photo credits and licences. The South African photos are illustrative and do not imply an affiliation. The assets are WebP derivatives shown in layout crops. Font and icon licences are in `public/licenses/`.

## Submission activation

The form component supports contact, Farmers Club/programme registration, and corporate partnership enquiries. The GitHub Pages build only enables form inputs when both repository variables `AGRY_SUBMISSIONS_URL` (HTTPS endpoint) and `AGRY_TURNSTILE_SITE_KEY` (public widget key) are configured and a deployment is triggered. Until then, buttons show the existing direct email contact and no personal data is collected on the site.

Do not set these variables on the live build until the owner has approved the form privacy notice and the deployment has passed a labelled synthetic submission, duplicate-retry check, database access check and a confirmed test to an approved monitored mailbox. Keep CAPTCHA secrets, admin access and mail credentials exclusively on the server. A green UI check or reference in a local test is not proof of production delivery.
