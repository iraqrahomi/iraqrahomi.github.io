# Maintaining CyberAr

The deployed website is static HTML, CSS and JavaScript. There is no student account service, file-upload API or application database in this repository.

## Build and test

```sh
npm ci
npm run build:css
npm test
```

Commit `css/utilities.css` after changing utility classes in HTML, JavaScript or catalogue data. Tailwind is a development dependency; visitors load the compiled stylesheet rather than a remote JavaScript compiler. Keep `package-lock.json` committed.

The test suite covers catalogue rendering boundaries, URL validation, search edge cases, failed requests, denied clipboard access, prompt pagination, keyboard navigation and service-worker caching. DOM and worker simulations complement browser checks; they do not emulate a physical phone or prove the absence of all vulnerabilities.

## Browser review

`/tests/responsive.html` is an unlinked, noindex review fixture for same-origin pages at 360, 390, 768 and 1280 CSS pixels. It does not emulate iOS, native download dialogs or touch hardware. Check the mobile menu, long pages, library filters, prompt editor and horizontal overflow after layout changes.

## Data and URLs

`js/security.js` validates catalogue URLs and escapes fields before the legacy HTML-template renderers use them. Search uses the original text rather than HTML-encoded display values. The shared search and prompt editor construct text nodes. Never insert raw user text into HTML or add executable URL schemes to catalogue records.

## Offline and release changes

Bump the version in `sw.js` after changing core assets. Keep the core cache and optional page list current. PDF downloads and other same-origin projects deliberately bypass the worker. An unavailable, uncached navigation receives an explanatory offline page. A first visit while offline cannot install the worker, and downloaded PDFs are not automatically available offline.

The HTML meta CSP restricts scripts to this origin. It does not provide `frame-ancestors` or other HTTP-only headers. A hosting layer that supports response headers is needed to add those protections. Do not add unsupported meta tags and report the headers as fixed.
