import { articles } from "../data/articles.js";
import { projects } from "../data/projects.js";

const ARROW =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/* ---------- Helpers ---------- */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function chips(list) {
  const ul = el("ul", "chips");
  list.forEach((item) => ul.append(el("li", "", item)));
  return ul;
}

// image : chemin unique, ou { light, dark } pour suivre le thème
function images(image, alt) {
  const sources = typeof image === "string" ? { light: image } : image;
  return Object.entries(sources).map(([theme, src], index) => {
    const img = el("img", sources.dark ? `only-${theme}` : "");
    img.src = src;
    img.alt = index === 0 ? alt : "";
    img.loading = "lazy";
    return img;
  });
}

/* ---------- Articles : liste numérotée ---------- */
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const articlesList = document.querySelector("#articles-list");
if (articlesList) {
  document.querySelector("#articles-empty")?.toggleAttribute("hidden", articles.length > 0);
  const count = document.querySelector("#articles-count");
  if (count) count.textContent = plural(articles.length, "article");
  articles.forEach((article, index) => {
    const item = el("li");
    item.dataset.reveal = "";
    const link = el("a", "post");
    link.href = article.url;
    const main = el("span", "post-main");
    main.append(el("strong", "post-title", article.title), el("span", "post-desc", article.description));
    const tags = el("span", "post-tags", article.tags.slice(0, 4).join(" · "));
    main.append(tags);
    const date = el("time", "post-date", article.date);
    date.dateTime = article.datetime;
    link.append(el("span", "post-num", String(index + 1).padStart(2, "0")), main, date);
    item.append(link);
    articlesList.append(item);
  });
}

/* ---------- Accueil : un seul contenu récent ---------- */
const recentItem = document.querySelector("#recent-item");
const latest = articles[0];
if (recentItem && latest) {
  const link = el("a", "recent");
  link.href = latest.url;
  link.dataset.reveal = "";
  const thumb = el("div", "recent-thumb");
  if (latest.image) thumb.append(...images(latest.image, ""));
  const text = el("div", "recent-text");
  text.append(el("p", "card-meta", `Article · ${latest.date}`), el("h2", "", latest.title), el("p", "", latest.description));
  const more = el("span", "recent-more", "Lire l’article");
  more.insertAdjacentHTML("beforeend", ARROW);
  text.append(more);
  link.append(thumb, text);
  recentItem.append(link);
}

/* ---------- Projets : cartes compactes ---------- */
const EXTERNAL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
const projectsList = document.querySelector("#projects-list");
if (projectsList) {
  document.querySelector("#projects-empty")?.toggleAttribute("hidden", projects.length > 0);
  const count = document.querySelector("#projects-count");
  if (count) count.textContent = plural(projects.length, "projet");
  projects.forEach((project) => {
    const card = el("article", "proj");
    card.dataset.reveal = "";
    const href = project.links[0]?.url;
    const external = href?.startsWith("http");
    const openIn = (link, url) => {
      if (url.startsWith("http")) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
    };
    if (project.image) {
      const frame = href ? el("a", "proj-media") : el("div", "proj-media");
      if (href) {
        frame.href = href;
        frame.tabIndex = -1;
        openIn(frame, href);
      }
      frame.append(...images(project.image, `Aperçu du projet ${project.title}`));
      card.append(frame);
    }
    const body = el("div", "proj-body");
    const title = el("h2", "proj-title");
    if (href) {
      const link = el("a", "", project.title);
      link.href = href;
      openIn(link, href);
      if (external) link.insertAdjacentHTML("beforeend", EXTERNAL);
      title.append(link);
    } else title.textContent = project.title;
    body.append(title, el("p", "proj-desc", project.description), chips(project.technologies));
    if (project.links.length) {
      const links = el("div", "proj-links");
      project.links.forEach((item) => {
        const link = el("a", "proj-link", item.label);
        link.href = item.url;
        openIn(link, item.url);
        if (item.icon) {
          const icon = el("i", item.icon);
          icon.setAttribute("aria-hidden", "true");
          link.prepend(icon);
        }
        links.append(link);
      });
      body.append(links);
    }
    card.append(body);
    projectsList.append(card);
  });
}

/* ---------- Car rapide : il écrit « Serigne », repart, puis repasse le ramasser ---------- */
const drive = document.querySelector(".name-drive");
if (drive && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const word = drive.querySelector(".name-text");
  const bus = drive.querySelector(".name-bus");
  drive.closest("h1")?.classList.add("is-driving");
  const WRITE = 2800, HOLD = 2600, ERASE = 2800, EMPTY = 900;
  const CYCLE = WRITE + HOLD + ERASE + EMPTY;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  let start = null;
  const tick = (now) => {
    start ??= now;
    const t = (now - start) % CYCLE;
    const w = word.offsetWidth;
    const b = bus.offsetWidth;
    const from = w + 40; // à droite du mot
    const to = -b - 40; // sorti à gauche
    let x = from, clip = "inset(0 100% 0 0)", opacity = 0;
    if (t < WRITE) {
      // passe 1 : les lettres apparaissent derrière le car
      const p = t / WRITE;
      x = from + (to - from) * ease(p);
      clip = `inset(0 0 0 ${clamp(x + b * 0.82, 0, w)}px)`;
      opacity = clamp(Math.min(p, 1 - p) * 12, 0, 1);
    } else if (t < WRITE + HOLD) {
      clip = "inset(0 0 0 0)";
    } else if (t < WRITE + HOLD + ERASE) {
      // passe 2 : le car repasse et ramasse les lettres
      const p = (t - WRITE - HOLD) / ERASE;
      x = from + (to - from) * ease(p);
      clip = `inset(0 ${clamp(w - (x + b * 0.1), 0, w)}px 0 0)`;
      opacity = clamp(Math.min(p, 1 - p) * 12, 0, 1);
    }
    word.style.clipPath = clip;
    bus.style.opacity = opacity;
    bus.style.transform = `translate(${x}px, ${Math.sin(now / 85) * 1.3}px)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Apparition au défilement (flou → net, en cascade) ---------- */
function setupReveal() {
  const items = [...document.querySelectorAll("[data-reveal]:not(.is-visible)")];
  const show = (item, order = 0) => {
    item.style.setProperty("--reveal-delay", `${order * 110}ms`);
    item.classList.add("is-visible");
  };
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach((item) => show(item));
    return;
  }
  // Ce qui est déjà à l'écran apparaît tout de suite, en cascade.
  const pending = [];
  let order = 0;
  items.forEach((item) => {
    if (item.getBoundingClientRect().top < window.innerHeight * 0.95) show(item, order++);
    else pending.push(item);
  });
  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, index) => {
          show(entry.target, index);
          observer.unobserve(entry.target);
        });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
  );
  pending.forEach((item) => observer.observe(item));
  // Filet de sécurité : rien ne doit rester masqué.
  window.setTimeout(() => {
    document.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((item) => {
      if (item.getBoundingClientRect().top < window.innerHeight) show(item);
    });
  }, 2500);
}
setupReveal();
