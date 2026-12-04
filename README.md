# Portfolio

Site statique (HTML, CSS et JavaScript, sans framework) : une page d’accueil,
une liste de projets, une liste d’articles et une page de lecture commune.

## Lancer le site

Depuis ce dossier :

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000/>. Ouvrir les fichiers directement
(`file://`) ne fonctionne pas : le navigateur bloque le chargement des données
et des articles.

## Organisation

```text
index.html                 Accueil (présentation, expériences, formation, compétences)
projets.html               Liste des projets
articles.html              Liste des articles
article.html               Page de lecture commune (article.html?slug=…)

articles/                  Contenu des articles, en Markdown

assets/
  css/style.css            Tout le design (variables, composants, pages)
  js/
    theme.js               Thème clair / sombre (chargé dans <head>)
    profile.js             Applique profile.yml à la page (nom, e-mail, liens…)
    main.js                Listes de projets et d’articles, animations
    article-viewer.js      Rendu des articles (Markdown, sommaire, code, Mermaid)
  data/
    profile.yml            Identité, contacts, disponibilité, CV (local, non versionné)
    profile.example.yml    Version publique utilisée en ligne
    projects.js            Liste des projets
    articles.js            Liste des articles
  fonts/                   Junicode (titres), licence OFL incluse
  docs/                    CV en PDF
  images/
    brand/                 Avatar, car rapide, favicon, image de partage
    articles/<article>/    Couverture et schémas de chaque article
    projects/              Captures des projets (versions claire et sombre)
  videos/articles/         Vidéos intégrées aux articles

_sources/                  Originaux bruts (PNG 4K, vidéos) : local, non versionné
```

Les images publiées sont redimensionnées (1600 px de large, WebP ou JPEG) ;
les fichiers d’origine restent dans `_sources/`, ignoré par Git.

## Modifier les informations personnelles

Tout se trouve dans `assets/data/profile.yml`. Ce fichier reste **local** : il
est ignoré par Git et n’est jamais envoyé sur GitHub. Le site en ligne lit à la
place `assets/data/profile.example.yml`, la version publique (e-mail de contact compris).
Pour démarrer sur une nouvelle machine : copier `profile.example.yml` en
`profile.yml`, puis le compléter.

- `name`, `email` et les liens `social` sont appliqués sur toutes les pages ;
- `availability` : phrase du badge vert en haut de l’accueil
  (par exemple « Disponible pour un stage à partir d’avril 2027 »).
  Laisser vide pour masquer le badge ;
- `cv` : chemin du CV en PDF (par exemple `assets/docs/cv-serigne-mbaye.pdf`).
  Laisser vide pour masquer le bouton « Télécharger mon CV ».

Les expériences, la formation et les compétences se modifient directement dans
`index.html`.

## Ajouter un article

1. Créer un fichier Markdown dans `articles/`, par exemple `articles/mon-article.md`.
2. Ajouter l’article **au début** de `assets/data/articles.js` : il deviendra
   l’article affiché dans « Récemment » sur l’accueil.

```js
{
  slug: "mon-article",
  date: "1 décembre 2026",
  datetime: "2026-12-01",
  author: "Serigne MBAYE",
  tags: ["Python", "Data"],
  title: "Titre de mon article",
  description: "Une phrase courte qui présente l’article.",
  image: "assets/images/articles/mon-article/cover.webp",
  url: "article.html?slug=mon-article",
},
```

Le nom utilisé après `slug=` doit être identique au nom du fichier, sans `.md`.
Pour une image qui suit le thème, `image` accepte aussi
`{ light: "…-light.jpg", dark: "…-dark.jpg" }`.

## Ajouter un projet

Ajouter une entrée dans `assets/data/projects.js` :

```js
{
  title: "Nom du projet",
  image: "assets/images/projects/mon-projet.webp",
  description: "Une courte description du projet.",
  technologies: ["Python", "PostgreSQL"],
  links: [
    { label: "Code source", url: "https://github.com/profil/projet" },
    { label: "Lire l’article", url: "article.html?slug=mon-article" },
  ],
},
```

Le premier lien devient le bouton principal.

## Dans les articles

Image :

```md
![Description de l’image](assets/images/articles/mon-article/schema.webp)
```

Diagramme Mermaid (dessiné automatiquement, aux couleurs du site) :

Vidéo :

```html
<figure class="article-video">
  <video controls preload="none" playsinline poster="assets/images/articles/mon-article/cover.webp">
    <source src="assets/videos/articles/mon-article.mp4" type="video/mp4" />
  </video>
  <figcaption>Légende de la vidéo.</figcaption>
</figure>
```

````md
```mermaid
flowchart LR
  A[Idée] --> B[Développement]
  B --> C[Publication]
```
````
