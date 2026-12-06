# Website

My personal website and writing, built as a dependency-free static site with HTML, CSS and Node.js.

# Development

Edit the files in `site/` directly. To create the deployable site, run `npm run build`; the generated files are written to `dist/`.

# Deployment

The site is deployed via Netlify on pushes to master. Netlify serves the generated `dist/` directory, configured in [netlify.toml](./netlify.toml).

