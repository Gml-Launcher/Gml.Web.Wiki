# Website

This website is built using [Docusaurus](https://docusaurus.io/), a modern static website generator.

## Installation

```bash
yarn
```

## Local Development

```bash
yarn start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

## Build

```bash
yarn build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

## Deployment

The [GitHub Pages workflow](.github/workflows/pages.yml) publishes the site on every push to `master`. To redeploy manually, open **Actions → GitHub Pages → Run workflow** and select `master`.

In **Settings → Pages**, set **Source** to **GitHub Actions** and configure the custom domain. The workflow runs `npm ci` and `npm run build`, then deploys the contents of `build/`.

The site uses the domain root (`/`). Assets and links will not work correctly under the default `/Gml.Web.Wiki/` project path. If the domain differs from `gml-launcher.ru`, update `url` in `docusaurus.config.js` before deploying.
