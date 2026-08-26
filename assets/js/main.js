import { articles } from "./articles.js";
import { projects } from "./projects.js";

const header = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const articlesList = document.querySelector("#articles-list");
const articlesEmpty = document.querySelector("#articles-empty");
const projectsList = document.querySelector("#projects-list");
const projectsEmpty = document.querySelector("#projects-empty");

const pipelineFigure = document.querySelector(".pipeline-figure");
const bioIntro = document.querySelector(".bio-intro");
if (pipelineFigure && bioIntro) bioIntro.after(pipelineFigure);

menuToggle?.addEventListener("click", () => {
  const isOpen = header.classList.toggle("nav-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".mobile-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    header.classList.remove("nav-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

if (articlesList && articles.length === 0) articlesEmpty.hidden = false;
articles.forEach((article) => {
  if (!articlesList) return;
  const card = document.createElement("article");
  const imageLink = document.createElement("a");
  const image = document.createElement("img");
  const body = document.createElement("div");
  const meta = document.createElement("p");
  const title = document.createElement("h2");
  const link = document.createElement("a");
  const description = document.createElement("p");
  const tags = document.createElement("ul");

  card.className = "article-list-card";
  imageLink.href = article.url;
  image.className = "article-list-cover";
  image.src = article.image;
  image.alt = `Couverture de l’article « ${article.title} »`;
  image.loading = "lazy";
  imageLink.append(image);
  body.className = "article-list-body";
  meta.className = "article-list-meta";
  meta.textContent = `${article.author} · ${article.date}`;
  link.href = article.url;
  link.textContent = article.title;
  title.append(link);
  description.textContent = article.description;
  tags.className = "article-tags";
  article.tags.forEach((tagName) => {
    const tag = document.createElement("li");
    tag.textContent = tagName;
    tags.append(tag);
  });
  body.append(meta, title, description, tags);
  card.append(imageLink, body);
  articlesList.append(card);
});

if (projectsList && projects.length === 0) projectsEmpty.hidden = false;
projects.forEach((project) => {
  if (!projectsList) return;
  const item = document.createElement("article");
  const heading = document.createElement("h2");
  const description = document.createElement("p");
  const tags = document.createElement("ul");
  const actions = document.createElement("div");
  item.className = "project-item";
  heading.textContent = project.title;
  description.textContent = project.description;
  tags.className = "project-tags";
  project.technologies.forEach((technology) => {
    const tag = document.createElement("li");
    tag.textContent = technology;
    tags.append(tag);
  });
  actions.className = "project-links";
  project.links.forEach((projectLink) => {
    const link = document.createElement("a");
    const icon = document.createElement("i");
    link.href = projectLink.url;
    link.textContent = projectLink.label;
    icon.className = projectLink.icon;
    icon.setAttribute("aria-hidden", "true");
    link.prepend(icon);
    if (projectLink.url.startsWith("http")) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    actions.append(link);
  });
  item.append(heading, description, tags, actions);
  projectsList.append(item);
});
