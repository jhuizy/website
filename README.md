# Jordan Huizenga’s website

A static personal website built with HTML, CSS, and Node.js. Posts are authored in Markdown and rendered to HTML at build time with [Marked](https://marked.js.org/).

## Write a post

Add a `.md` file under `content/posts/` with YAML frontmatter at the top:

````yaml
---
title: "Post title"
date: 2026-12-06
category: "Technology"
slug: "post-title"
description: "A short description for search and link previews."
socialImage: "/media/post-image.jpg"
draft: false
---

## A section

Write the article using Markdown. Use fenced `bash` or `yaml` code blocks for syntax colors and copy buttons.
````

The build creates `/posts/post-title/` and adds the post to the homepage automatically. Put images in `static/media/` and refer to them with `/media/filename.jpg`.

## Build and preview

Run `npm ci` to install the build dependency, then `npm run build`. The generated site is written to `dist/`.

To preview the built site locally, run `python3 -m http.server 8000 --directory dist` and open [http://localhost:8000](http://localhost:8000).

Netlify builds from `dist/` using the command in [netlify.toml](./netlify.toml).
