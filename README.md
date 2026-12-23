# AscentAI website

Website for the AscentAI climbing video analysis app, in English and German. Static HTML, hosted on GitHub Pages.

## Impressum details

Address and email live under `legal` in `site.config.json`. They appear publicly in the Impressum, the privacy policy and on the contact page, so update them there when they change. `phone`, `vatId` and `businessName` are optional.

The deploy stops with an error while a required detail is missing. The version already online stays up in that case.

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

1. **Google Search Console:** add `https://ascentai.top/` as a "URL prefix" property, choose the HTML tag method, and put the code from the tag into `googleSiteVerification` in `site.config.json`. Deploy, then click Verify.
2. Submit `sitemap.xml` in Search Console, then request indexing for the home page.
3. **Bing Webmaster Tools** can import the verified site from Search Console.
4. **Google Play Console:** enter the website address in the store listing's contact details, so the listing links to the site. Do not use this site's privacy page as the app's privacy policy: it only covers the website.

The address `https://ascentai.top` comes from Settings > Pages. If it changes there, the next deploy updates all canonical links and the sitemap.

The home page also shows the Google Play rating with its date. Update that line in both `home.html` files now and then.

## See which buttons lead to installs

Each Google Play button carries its own campaign label. In Play Console, open the acquisition reports and filter by UTM campaign (`site_en`, `site_de`) and medium (`hero`, `header`, `closing`, `guide-technique`, `guide-metrics`, `about`). The website itself tracks nobody.
