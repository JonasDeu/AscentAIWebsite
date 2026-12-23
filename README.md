# AscentAI website

Website for the AscentAI climbing video analysis app, in English and German. Static HTML, hosted on GitHub Pages.

## Before the first deploy

Fill in `legal` in `site.config.json`: street, postal code, city, country and email. `phone`, `vatId` and `businessName` are optional. These details appear publicly in the Impressum, the privacy policy and on the contact page.

The deploy stops with an error while any of them are missing. The previous version of the site stays online in that case.

## Build and preview

Needs Node 20 or newer, no packages to install.

```bash
node build.mjs
```

The result is in `dist/`. To preview it at the root of a local server:

```bash
SITE_URL=http://localhost:8000 node build.mjs && python3 -m http.server 8000 -d dist
```

The build fails if an internal link or image points to nothing.

## Edit

| What | Where |
| --- | --- |
| Page text | `src/pages/en/` and `src/pages/de/` |
| Page title and Google description | first line of each page file |
| Header, footer, SEO tags, sitemap | `build.mjs` |
| Design | `src/assets/styles.css` |
| Address, email, verification codes | `site.config.json` |

Set `modified` in the first line of a page when its content changes. It ends up in the sitemap.

## Deploy

Every push to `main` builds and publishes the site (`.github/workflows/static.yml`).

## Get found on Google

1. **Use a custom domain if you can.** Set it under Settings > Pages and enable "Enforce HTTPS". The next deploy uses it for all canonical links and the sitemap. On `jonasdeu.github.io/AscentAIWebsite/`, search engines ignore `robots.txt`, because they only read it at the root of a domain.
2. **Google Search Console:** add the site as a "URL prefix" property, choose the HTML tag method, and put the code from the tag into `googleSiteVerification` in `site.config.json`. Deploy, then click Verify.
3. Submit `sitemap.xml` in Search Console, then request indexing for the home page.
4. **Bing Webmaster Tools** can import the verified site from Search Console.
5. **Google Play Console:** enter the website address in the store listing's contact details, so the listing links to the site. Do not use this site's privacy page as the app's privacy policy: it only covers the website.

## See which buttons lead to installs

Each Google Play button carries its own campaign label. In Play Console, open the acquisition reports and filter by UTM campaign (`site_en`, `site_de`) and medium (`hero`, `header`, `closing`, `guide-technique`, `guide-metrics`, `about`). The website itself tracks nobody.
