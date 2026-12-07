const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const postsDirectory = path.join(root, 'content', 'posts');

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[character]));
}

function isSafeUrl(href = '') {
  try {
    const url = new URL(href, 'https://blog.jhuizy.com');
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol);
  } catch {
    return false;
  }
}

function highlightCode(code, language = '') {
  const lines = escapeHtml(code).split('\n');
  if (['yaml', 'yml'].includes(language.toLowerCase())) {
    return lines.map((line) => {
      const keyValue = line.match(/^(\s*)([\w-]+)(:)(.*)$/);
      if (keyValue) {
        const [, indent, key, colon, value] = keyValue;
        return `${indent}<span class="syntax-key">${key}</span>${colon}<span class="syntax-value">${value}</span>`;
      }
      return line.replace(/^(\s*-\s+)(.*)$/, '$1<span class="syntax-command">$2</span>');
    }).join('\n');
  }

  if (['bash', 'sh', 'shell', 'zsh'].includes(language.toLowerCase())) {
    return lines.map((line) => line.replace(/^(\s*)(\S+)(.*)$/, (match, indent, first, rest) => {
      const className = first.startsWith('--') ? 'syntax-key' : (first.includes('=') ? 'syntax-variable' : 'syntax-command');
      const highlightedRest = rest.replace(/(\$[A-Za-z_][A-Za-z_0-9]*)/g, '<span class="syntax-variable">$1</span>');
      return `${indent}<span class="${className}">${first}</span>${highlightedRest}`;
    })).join('\n');
  }

  return lines.join('\n');
}

const renderer = new marked.Renderer();
renderer.code = ({ text, lang }) => {
  const language = (lang || '').split(/\s+/, 1)[0];
  const label = language ? `${language} code sample` : 'Code sample';
  return `<div class="code-sample"><div class="code-toolbar"><span class="visually-hidden copy-status" aria-live="polite"></span><button class="copy-button" type="button" aria-label="Copy ${escapeHtml(label)}">Copy</button></div><pre tabindex="0" aria-label="${escapeHtml(label)}"><code>${highlightCode(text, language)}</code></pre></div>\n`;
};
renderer.html = ({ text }) => escapeHtml(text);
renderer.link = function renderLink({ href, title, tokens }) {
  const text = this.parser.parseInline(tokens);
  if (!isSafeUrl(href)) return text;
  const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
  return `<a href="${escapeHtml(href)}"${titleAttribute}>${text}</a>`;
};
renderer.image = ({ href, title, text }) => {
  if (!isSafeUrl(href)) return escapeHtml(text);
  const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
  return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttribute} loading="lazy">`;
};
marked.use({ renderer });

function parseFrontmatter(source, filePath) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`Missing YAML frontmatter: ${path.relative(root, filePath)}`);

  const attributes = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([\w-]+):\s*(.*)$/);
    if (!field) continue;
    let value = field[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    attributes[field[1]] = field[1] === 'draft' ? value === 'true' : value;
  }

  return { attributes, markdown: match[2] };
}

function listMarkdownFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? listMarkdownFiles(entryPath) : (entry.name.endsWith('.md') ? [entryPath] : []);
  });
}

function formatDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return { label: date, dayMonth: date, year: '' };
  return {
    label: new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed),
    dayMonth: new Intl.DateTimeFormat('en-AU', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(parsed),
    year: parsed.getUTCFullYear()
  };
}

function readPosts() {
  return listMarkdownFiles(postsDirectory).map((filePath) => {
    const { attributes, markdown } = parseFrontmatter(fs.readFileSync(filePath, 'utf8'), filePath);
    if (attributes.draft) return null;
    if (!attributes.title || !/^\d{4}-\d{2}-\d{2}$/.test(attributes.date || '')) {
      throw new Error(`Post needs a title and YYYY-MM-DD date: ${path.relative(root, filePath)}`);
    }
    const fallbackSlug = path.basename(filePath, '.md').replace(/^\d{4}-\d{2}-\d{2}--?/, '');
    const slug = attributes.slug || fallbackSlug;
    if (!/^[a-z0-9-]+$/i.test(slug)) throw new Error(`Invalid post slug "${slug}" in ${filePath}`);
    return { ...attributes, slug, markdown, dateParts: formatDate(attributes.date) };
  }).filter(Boolean).sort((first, second) => second.date.localeCompare(first.date));
}

function renderPostList(posts) {
  return posts.map((post) => `<a class="article-row" href="/posts/${escapeHtml(post.slug)}/"><time class="article-date" datetime="${escapeHtml(post.date)}">${escapeHtml(post.dateParts.dayMonth)}<br>${escapeHtml(post.dateParts.year)}</time><span class="article-title"><span class="article-category">${escapeHtml(post.category || 'Writing')}</span><strong>${escapeHtml(post.title)}</strong></span><span class="article-arrow" aria-hidden="true">↗</span></a>`).join('\n');
}

function renderPost(post, template) {
  const body = post.markdown.replace(/^\s*#\s+[^\n]+\n+/, '');
  const content = marked.parse(body, { gfm: true });
  const values = {
    TITLE: post.title,
    DESCRIPTION: post.description || '',
    SOCIAL_IMAGE: post.socialImage || 'https://github.com/jhuizy.png?size=512',
    CATEGORY: post.category || 'Writing',
    DATE_LABEL: post.dateParts.label,
    CONTENT: content
  };
  return template.replace(/\{\{(TITLE|DESCRIPTION|SOCIAL_IMAGE|CATEGORY|DATE_LABEL|CONTENT)\}\}/g, (token, key) => (
    key === 'CONTENT' ? values[key] : escapeHtml(values[key])
  ));
}

fs.rmSync(output, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), output, { recursive: true });
fs.cpSync(path.join(root, 'static', 'media'), path.join(output, 'media'), { recursive: true });

const posts = readPosts();
const indexPath = path.join(output, 'index.html');
const indexHtml = fs.readFileSync(indexPath, 'utf8');
fs.writeFileSync(indexPath, indexHtml.replace('<!-- POSTS -->', renderPostList(posts)));

const postTemplate = fs.readFileSync(path.join(root, 'templates', 'post.html'), 'utf8');
for (const post of posts) {
  const postPath = path.join(output, 'posts', post.slug, 'index.html');
  fs.mkdirSync(path.dirname(postPath), { recursive: true });
  fs.writeFileSync(postPath, renderPost(post, postTemplate));
}

console.log(`Static site built in dist/ (${posts.length} Markdown post${posts.length === 1 ? '' : 's'})`);
