# Comment j’ai automatisé l’intégration de mes données dans SharePoint

_Août 2026_

Dans ce projet, mon objectif était simple : remplacer un reporting manuel par une chaîne de données automatisée, fiable et reproductible. Les équipes continuent à consulter leurs fichiers Excel dans SharePoint, mais leur préparation ne dépend plus d’une succession d’exports et de manipulations manuelles.

Je présente ici l’architecture et les choix principaux, sans entrer dans les règles métier propres à l’entreprise ni dans les paramètres sensibles de l’environnement.

## Le besoin

Les données commerciales sont saisies dans Odoo, puis utilisées pour produire des reportings hebdomadaires et mensuels. Une préparation manuelle entraîne plusieurs risques : oubli d’une étape, formule différente d’un fichier à l’autre, données anciennes ou document déposé au mauvais endroit.

J’ai donc construit un pipeline capable de :

- récupérer les données utiles depuis Odoo ;
- les centraliser dans PostgreSQL ;
- appliquer les transformations nécessaires avec Python ;
- produire un classeur Excel structuré ;
- publier automatiquement le résultat dans SharePoint.

## L’architecture générale

Chaque composant a une responsabilité précise. Odoo reste la source métier, PostgreSQL conserve une version centralisée des données et Python prend en charge la préparation du reporting. SharePoint reste, lui, l’espace de consultation familier des utilisateurs.

## De l’extraction à la transformation

Les loaders Python interrogent Odoo et chargent les données dans un schéma brut de PostgreSQL. Cette séparation permet de conserver une source cohérente avant d’appliquer les filtres et les calculs du reporting.

Une requête SQL récupère ensuite uniquement les colonnes nécessaires. Le résultat est chargé dans un `DataFrame` pandas, une structure tabulaire qui facilite le nettoyage, les contrôles et les agrégations.

```python
query = """
    SELECT opportunity_id, stage, amount, updated_at
    FROM raw.crm_opportunities
"""

dataframe = pandas.read_sql(query, connection)
```

Les règles métier ont été isolées dans des fonctions dédiées. Ce choix évite de mélanger l’accès aux données, les calculs et la génération du document. Il rend aussi chaque étape plus facile à tester et à faire évoluer.

## Générer le classeur sans fichier temporaire

Le reporting est construit avec pandas et openpyxl. Le classeur est écrit dans un objet `BytesIO`, c’est-à-dire un fichier conservé en mémoire pendant l’exécution.

```python
from io import BytesIO

output = BytesIO()

with pandas.ExcelWriter(output, engine="openpyxl") as writer:
    dataframe.to_excel(writer, sheet_name="Reporting", index=False)

output.seek(0)
```

Cette approche limite les écritures sur le disque et convient bien à une exécution automatisée ou conteneurisée. Le contenu obtenu peut être transmis directement au service chargé de la publication.

## Publier dans SharePoint

Pour publier le classeur automatiquement, le pipeline utilise deux services qui ont des rôles différents : **Microsoft Entra ID** contrôle l’identité et les autorisations de l’application, tandis que **Microsoft Graph** lui permet d’agir sur SharePoint.

### Microsoft Entra ID : prouver l’identité du pipeline

Microsoft Entra ID est le service de gestion des identités et des accès de Microsoft. Il ne sert pas à transférer le fichier Excel. Son rôle est de répondre à deux questions : **quelle application fait la demande ?** et **a-t-elle le droit d’accéder à cette ressource ?**

J’y ai déclaré le pipeline comme une application. Cette inscription lui fournit une identité technique composée notamment de trois éléments :

- le `tenant_id`, qui identifie l’organisation Microsoft 365 ;
- le `client_id`, qui identifie l’application ;
- un secret applicatif, qui lui permet de prouver son identité.

Le pipeline fonctionne sans utilisateur connecté. Il utilise donc le flux OAuth 2.0 `client_credentials` : l’application présente ses propres identifiants à Entra ID et reçoit, si elle est reconnue et autorisée, un **jeton d’accès temporaire**. Ce jeton décrit les permissions accordées à l’application ; ce n’est ni le mot de passe d’un utilisateur ni une autorisation illimitée.

Dans ce projet, l’application ne doit disposer que des droits nécessaires à la bibliothèque SharePoint concernée. C’est le principe du moindre privilège : limiter l’impact possible d’une erreur ou d’un identifiant compromis.

### Microsoft Graph : exécuter l’opération dans SharePoint

Microsoft Graph est l’API qui donne un point d’entrée commun aux services Microsoft 365. Une fois authentifié, le pipeline lui envoie des requêtes HTTP pour retrouver le site et sa bibliothèque de documents, vérifier la présence d’un fichier, puis créer ou mettre à jour le classeur dans SharePoint.

Graph ne décide donc pas seul qui a le droit d’accéder au document. Il reçoit le jeton délivré par Entra ID, vérifie qu’il autorise l’opération demandée, puis transmet l’action au service SharePoint.

On peut résumer leur relation ainsi :

- **Entra ID remet le badge d’accès** après avoir vérifié l’identité et les droits ;
- **Microsoft Graph est la porte d’entrée technique** utilisée avec ce badge ;
- **SharePoint est la destination** dans laquelle le fichier est enregistré.

Les identifiants et les secrets ne sont jamais enregistrés dans le dépôt Git. Ils sont fournis à l’application au moment de l’exécution par des variables d’environnement ou un gestionnaire de secrets.

```mermaid
sequenceDiagram
    participant P as Pipeline Python
    participant E as Microsoft Entra ID
    participant G as Microsoft Graph
    participant S as SharePoint

    P->>E: Identité de l’application
    E->>E: Vérification des droits
    E-->>P: Jeton d’accès temporaire
    P->>G: Requête + jeton + classeur
    G->>G: Vérification du jeton
    G->>S: Création ou mise à jour
    S-->>G: Résultat de l’opération
    G-->>P: Confirmation
```

Le client prend également en compte les incidents temporaires. Lorsqu’un service distant est momentanément indisponible ou limite le nombre de requêtes, le pipeline attend avant de réessayer. Les erreurs définitives restent visibles dans les journaux afin de pouvoir être diagnostiquées.

## Orchestrer les exécutions

Prefect lance les traitements selon le calendrier prévu et garantit leur ordre d’exécution : actualisation des données, transformation, création du classeur, puis publication.

L’orchestration apporte trois éléments importants :

- une planification reproductible ;
- des journaux centralisés pour suivre chaque étape ;
- la possibilité d’identifier et de relancer un traitement en échec.

Le pipeline produit ainsi les reportings attendus sans intervention quotidienne, tout en gardant une trace de ce qui a été exécuté.

## Ce que ce projet démontre

Ce projet va au-delà de l’analyse d’un jeu de données. J’ai conçu la circulation complète de l’information, depuis le système source jusqu’au document utilisé par les équipes.

Il mobilise des compétences de Data Analyst et de Data Engineering : compréhension du besoin métier, interrogation SQL, transformation avec pandas, génération de fichiers, intégration d’API, authentification applicative, gestion des erreurs et orchestration de workflows.

## Résultat

La solution réduit les manipulations répétitives et garantit que les mêmes règles sont appliquées à chaque exécution. Les données sont plus faciles à tracer, les fichiers conservent une structure homogène et les utilisateurs retrouvent le reporting directement dans SharePoint, sans changer leurs habitudes.

Le point essentiel est là : la complexité technique reste dans le pipeline, tandis que le résultat demeure simple pour les équipes.
