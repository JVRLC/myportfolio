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
  renderOdooEvolutionVisual();
  renderTableOfContents();
  renderArticleNavigation();
  configureSharing();
  updateMetadata();
  renderMermaidDiagrams().finally(enhanceCodeBlocks);
}

async function enhanceCodeBlocks() {
  const blocks = [...content.querySelectorAll("pre")];
  if (blocks.length === 0) return;

  let highlighter;
  try {
    const module = await import(
      "https://cdn.jsdelivr.net/npm/highlight.js@11/+esm"
    );
    highlighter = module.default;
  } catch (error) {
    console.warn("Coloration syntaxique non chargée :", error);
  }

  const languageNames = {
    python: "Python",
    json: "JSON",
    http: "HTTP",
    text: "Texte",
  };

  blocks.forEach((pre) => {
    const code = pre.querySelector("code");
    if (!code || pre.parentElement?.classList.contains("code-block")) return;

    const languageClass = [...code.classList].find((name) =>
      name.startsWith("language-"),
    );
    const language = languageClass?.replace("language-", "") || "text";
    const wrapper = document.createElement("div");
    const toolbar = document.createElement("div");
    const label = document.createElement("span");
    const copyButton = document.createElement("button");

    wrapper.className = "code-block";
    toolbar.className = "code-toolbar";
    label.textContent = languageNames[language] || language.toUpperCase();
    copyButton.type = "button";
    copyButton.textContent = "Copier";
    copyButton.setAttribute("aria-label", `Copier le code ${label.textContent}`);
    copyButton.addEventListener("click", async () => {
      await navigator.clipboard.writeText(code.textContent);
      copyButton.textContent = "Copié";
      window.setTimeout(() => {
        copyButton.textContent = "Copier";
      }, 1600);
    });

    toolbar.append(label, copyButton);
    pre.before(wrapper);
    wrapper.append(toolbar, pre);
    if (highlighter) highlighter.highlightElement(code);
  });
}

function renderOdooEvolutionVisual() {
  if (metadata.slug !== "odoo-api-xml-rpc-json-2") return;

  const visual = document.createElement("section");
  visual.className = "odoo-evolution-visual";
  visual.setAttribute("aria-labelledby", "odoo-visual-title");
  visual.innerHTML = `
    <div class="odoo-visual-heading">
      <p>Deux générations d’API · un même cœur</p>
      <h2 id="odoo-visual-title">Du protocole à l’ORM Odoo</h2>
    </div>
    <div class="odoo-visual-scene">
      <div class="odoo-api-stack odoo-api-legacy">
        <span class="odoo-version">Odoo 18</span>
        <strong>XML-RPC</strong>
        <small>common → uid → object</small>
      </div>
      <div class="odoo-flow odoo-flow-left" aria-hidden="true">
        <span></span>
      </div>
      <div class="odoo-orm-core">
        <span class="odoo-core-top">permissions</span>
        <strong>ORM Odoo</strong>
        <small>modèles · règles · métier</small>
      </div>
      <div class="odoo-flow odoo-flow-right" aria-hidden="true">
        <span></span>
      </div>
      <div class="odoo-api-stack odoo-api-modern">
        <span class="odoo-version">Odoo 19+</span>
        <strong>JSON-2</strong>
        <small>HTTP · API Key · JSON</small>
      </div>
    </div>
    <p class="odoo-visual-note">Le transport évolue. L’ORM reste le centre de l’intégration.</p>
  `;

  const firstDiagram = [...content.querySelectorAll("pre")].find((block) =>
    block.querySelector("code.language-mermaid"),
  );
  if (firstDiagram) firstDiagram.before(visual);
  else content.prepend(visual);

  visual.addEventListener("pointermove", (event) => {
    const bounds = visual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    visual.style.setProperty("--rotate-x", `${-y * 5}deg`);
    visual.style.setProperty("--rotate-y", `${x * 7}deg`);
  });
  visual.addEventListener("pointerleave", () => {
    visual.style.removeProperty("--rotate-x");
    visual.style.removeProperty("--rotate-y");
  });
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
  const links = [];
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
    links.push(link);
  });
  toc.hidden = false;
  observeTableOfContents(headings, links);
}

function observeTableOfContents(headings, links) {
  if (!("IntersectionObserver" in window)) return;

  const activate = (id) => {
    links.forEach((link) => {
      link.parentElement.classList.toggle(
        "is-active",
        link.getAttribute("href") === `#${id}`,
      );
    });
  };

  activate(headings[0].id);
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) activate(visible[0].target.id);
    },
    { rootMargin: "-90px 0px -68% 0px", threshold: 0 },
  );
  headings.forEach((heading) => observer.observe(heading));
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
    look: "handDrawn",
    handDrawnSeed: 18,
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
