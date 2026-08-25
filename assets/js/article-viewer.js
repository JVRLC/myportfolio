import { articles } from "./articles.js";

const content = document.querySelector("#article-content");
const articleHeader = document.querySelector("#article-header");
const articleCover = document.querySelector("#article-cover");
const progressBar = document.querySelector(".reading-progress span");
const slug = new URLSearchParams(window.location.search).get("slug");
const articleIndex = articles.findIndex((article) => article.slug === slug);
const metadata = articles[articleIndex];

if (!slug || !/^[a-z0-9-]+$/.test(slug) || !metadata) {
  showError();
} else {
  fetch(`articles/${slug}.md`)
    .then((response) => {
      if (!response.ok) throw new Error("Article introuvable");
      return response.text();
    })
    .then((markdown) => renderArticle(markdown))
    .catch(showError);
}

function renderArticle(markdown) {
  const words = markdown.trim().split(/\s+/).length;
  const readingTime = Math.max(1, Math.ceil(words / 220));
  const parsed = document.createElement("div");
  parsed.innerHTML = window.marked.parse(markdown);
  parsed.querySelector("h1")?.remove();
  content.innerHTML = parsed.innerHTML;

  document.querySelector("#article-title").textContent = metadata.title;
  document.querySelector("#article-description").textContent = metadata.description;
  document.querySelector("#article-author").textContent = `Par ${metadata.author}`;
  const date = document.querySelector("#article-date");
  date.textContent = metadata.date;
  date.dateTime = metadata.datetime;
  document.querySelector("#article-reading-time").textContent = `${readingTime} min de lecture`;
  renderTags();

  if (metadata.image) {
    articleCover.src = metadata.image;
    articleCover.alt = `Illustration de l’article « ${metadata.title} »`;
    articleCover.hidden = false;
  }

  articleHeader.hidden = false;
  document.title = `${metadata.title} — ${metadata.author}`;
  renderTableOfContents();
  renderArticleNavigation();
  configureSharing();
  updateMetadata();
  renderMermaidDiagrams();
}

function renderTags() {
  const tags = document.querySelector("#article-tags");
  metadata.tags.forEach((tagName) => {
    const tag = document.createElement("li");
    tag.textContent = tagName;
    tags.append(tag);
  });
}

function renderTableOfContents() {
  const headings = [...content.querySelectorAll("h2, h3")];
  if (headings.length < 2) return;
  const toc = document.querySelector("#article-toc");
  const list = document.querySelector("#article-toc-list");
  headings.forEach((heading, index) => {
    const id = slugify(heading.textContent) || `section-${index + 1}`;
    heading.id = id;
    const item = document.createElement("li");
    const link = document.createElement("a");
    if (heading.tagName === "H3") item.className = "toc-level-3";
    link.href = `#${id}`;
    link.textContent = heading.textContent;
    item.append(link);
    list.append(item);
  });
  toc.hidden = false;
}

function renderArticleNavigation() {
  configureArticleLink(document.querySelector("#previous-article"), articles[articleIndex - 1], "← Article précédent");
  configureArticleLink(document.querySelector("#next-article"), articles[articleIndex + 1], "Article suivant →");
}

function configureArticleLink(link, article, label) {
  if (!article) return;
  const caption = document.createElement("span");
  const title = document.createElement("strong");
  caption.textContent = label;
  title.textContent = article.title;
  link.href = article.url;
  link.append(caption, title);
  link.hidden = false;
}

function configureSharing() {
  const url = window.location.href;
  document.querySelector("#linkedin-share").href =
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}

function updateMetadata() {
  const absoluteImage = metadata.image ? new URL(metadata.image, window.location.href).href : "";
  setMeta("#meta-description", metadata.description);
  setMeta("#og-title", metadata.title);
  setMeta("#og-description", metadata.description);
  setMeta("#og-image", absoluteImage);
  setMeta("#og-url", window.location.href);
}

function setMeta(selector, value) {
  document.querySelector(selector)?.setAttribute("content", value);
}

function slugify(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function showError() {
  articleHeader.hidden = true;
  content.innerHTML = '<h1>Article introuvable</h1><p><a href="articles.html">Retour aux articles</a></p>';
}

async function renderMermaidDiagrams() {
  const blocks = [...content.querySelectorAll("pre code.language-mermaid")];
  if (blocks.length === 0) return;
  const { default: mermaid } = await import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs");
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "strict",
    flowchart: { curve: "basis", nodeSpacing: 30, rankSpacing: 38 },
    themeVariables: {
      fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: "15px",
      primaryColor: "#f0ecfb",
      primaryTextColor: "#37236f",
      primaryBorderColor: "#9b87d1",
      lineColor: "#8b7bb8",
      secondaryColor: "#ffffff",
      tertiaryColor: "#faf9fd",
    },
  });
  blocks.forEach((block) => {
    const diagram = document.createElement("div");
    diagram.className = "mermaid";
    diagram.textContent = block.textContent;
    block.parentElement.replaceWith(diagram);
  });
  await mermaid.run({ nodes: content.querySelectorAll(".mermaid") });
}

window.addEventListener("scroll", () => {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progressBar.style.width = `${Math.min(100, progress)}%`;
}, { passive: true });
