export const projects = [
  {
    title: "Power BI Gateway Monitor",
    image: "assets/images/articles/power-bi/04-gateway.webp",
    description:
      "Supervision en PowerShell d’une passerelle Power BI sur Windows Server : santé du service, tentatives de connexion RDP et charge du serveur, collectées toutes les 15 minutes en CSV pour un tableau de bord Power BI.",
    technologies: ["PowerShell", "Windows Server", "Power BI", "Task Scheduler", "GitHub Actions"],
    links: [
      { label: "Code source", url: "https://github.com/JVRLC/powerbi-gateway-monitor", icon: "fa-brands fa-github" },
      { label: "Lire l’article", url: "article.html?slug=power-bi-desktop-service", icon: "fa-regular fa-file-lines" },
    ],
  },
  {
    title: "Portfolio personnel",
    image: { light: "assets/images/projects/portfolio-light.jpg", dark: "assets/images/projects/portfolio-dark.jpg" },
    description:
      "Un portfolio statique, responsive et modulaire avec articles Markdown et diagrammes Mermaid.",
    technologies: ["HTML", "CSS", "JavaScript"],
    links: [],
  },
];
