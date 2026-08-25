# Portfolio

## Lancer le site

Depuis ce dossier :

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000/>.

## Modifier les informations personnelles

Modifie uniquement `assets/stuff.yml` pour changer le nom, les initiales, le
titre, la bio, l’e-mail et les liens sociaux. Ces informations sont chargées
automatiquement sur toutes les pages.

## Ajouter un article

1. Créer un fichier Markdown dans `articles/`, par exemple `articles/mon-article.md`.
2. Ouvrir `assets/js/articles.js`.
3. Ajouter l’article au début de la liste :

```js
{
  slug: "mon-article",
  date: "Août 2026",
  datetime: "2026-08-01",
  author: "Serigne MBAYE",
  source: "Publication personnelle",
  language: "🇫🇷",
  tags: ["JavaScript", "Open source"],
  title: "Titre de mon article",
  description: "Une phrase courte qui présente l’article.",
  image: "assets/images/mon-article.jpg",
  url: "article.html?slug=mon-article",
},
```

Le nom utilisé après `slug=` doit être identique au nom du fichier, sans `.md`.
Les articles apparaissent dans le même ordre que dans cette liste.

## Ajouter un projet

Ouvre `assets/js/projects.js`, puis ajoute une entrée :

```js
{
  title: "Nom du projet",
  description: "Une courte description du projet.",
  technologies: ["JavaScript", "Open source"],
  links: [
    { label: "Code source", url: "https://github.com/profil/projet", icon: "fa-brands fa-github" },
    { label: "Démo", url: "https://projet.example.com", icon: "fa-solid fa-arrow-up-right-from-square" },
  ],
},
```

### Ajouter des images

Place les images dans `assets/images/`. Le champ `image` définit la couverture.
Dans le contenu Markdown, ajoute une image ainsi :

```md
![Description de l’image](assets/images/mon-image.jpg)
```

### Ajouter un diagramme Mermaid

Utilise un bloc Mermaid dans le fichier Markdown :

````md
```mermaid
flowchart LR
  A[Idée] --> B[Développement]
  B --> C[Publication]
```
````

Le diagramme sera généré automatiquement dans la page de lecture.

## Organisation

```text
articles/              Contenu des articles
assets/css/style.css   Design du site
assets/images/         Images et couvertures
assets/stuff.yml       Identité et contacts
assets/js/articles.js  Liste des articles
assets/js/projects.js  Liste des projets
assets/js/profile.js   Chargement des informations personnelles
assets/js/main.js      Menu mobile et affichage des articles
article.html           Page commune de lecture
articles.html          Liste des articles
projets.html           Liste des projets
index.html             Page Bio
```
