import { articles } from "./articles.js";

const content = document.querySelector("#article-content");
const articleHeader = document.querySelector("#article-header");
const articleCover = document.querySelector("#article-cover");
const progressBar = document.querySelector(".reading-progress span");
const slug = new URLSearchParams(window.location.search).get("slug");

if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  showError();
} else {
  fetch(`articles/${slug}.md`)
    .then((response) => {
      if (!response.ok) throw new Error("Article introuvable");
      return response.text();
    })
    .then((markdown) => {
      const metadata = articles.find((article) =>
        article.url.endsWith(`slug=${slug}`),
      );
      const words = markdown.trim().split(/\s+/).length;
      const readingTime = Math.max(1, Math.ceil(words / 220));
      const parsed = document.createElement("div");
      parsed.innerHTML = window.marked.parse(markdown);
      const markdownTitle = parsed.querySelector("h1");
      const title = metadata?.title || markdownTitle?.textContent || "Article";

      markdownTitle?.remove();
      content.innerHTML = parsed.innerHTML;
      document.querySelector("#article-title").textContent = title;
      document.querySelector("#article-description").textContent =
        metadata?.description || "";
      document.querySelector("#article-date").textContent =
        metadata?.date || "";
      document.querySelector("#article-reading-time").textContent =
        `${readingTime} min de lecture`;
      if (metadata?.image) {
        articleCover.src = metadata.image;
        articleCover.alt = `Illustration de l’article « ${title} »`;
        articleCover.hidden = false;
      }
      articleHeader.hidden = false;
      document.title = `${title} — Serigne MBAYE`;
      renderMermaidDiagrams();
    })
    .catch(showError);
}

function showError() {
  content.innerHTML =
    '<h1>Article introuvable</h1><p><a href="index.html#articles">Retour aux articles</a></p>';
}

async function renderMermaidDiagrams() {
  const blocks = [...content.querySelectorAll("pre code.language-mermaid")];
  if (blocks.length === 0) return;

  const { default: mermaid } =
    await import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs");
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "strict",
    flowchart: { curve: "basis", nodeSpacing: 30, rankSpacing: 38 },
    themeVariables: {
      fontFamily:
        "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: "15px",
      primaryColor: "#f0ecfb",
      primaryTextColor: "#37236f",
      primaryBorderColor: "#9b87d1",
      lineColor: "#8b7bb8",
      secondaryColor: "#ffffff",
      tertiaryColor: "#faf9fd",
      clusterBkg: "#faf9fd",
      edgeLabelBackground: "#ffffff",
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

window.addEventListener(
  "scroll",
  () => {
    const scrollable =
      document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progressBar.style.width = `${Math.min(100, progress)}%`;
  },
  { passive: true },
);
