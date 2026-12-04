# De Power BI Desktop à Power BI Service : la chaîne complète d’un reporting automatisé

_Décembre 2026_

Un rapport Power BI qui ne vit que sur l’ordinateur de son auteur n’est pas un reporting : c’est un fichier. Pour qu’un tableau de bord serve réellement une équipe, il doit être publié, actualisé sans intervention et accessible aux bonnes personnes, au bon moment.

Dans cet article, je déroule la chaîne que j’ai mise en place, depuis les sources de données jusqu’aux utilisateurs, avec une actualisation automatique chaque jeudi matin. La vidéo ci-dessous la résume en une minute et demie ; les sections qui suivent détaillent chaque étape et les choix qui la rendent fiable.

<figure class="article-video">
  <video controls preload="none" playsinline poster="assets/images/articles/power-bi/00-titre.webp">
    <source src="assets/videos/articles/power-bi.mp4" type="video/mp4" />
    Votre navigateur ne peut pas lire cette vidéo.
  </video>
  <figcaption>La chaîne de production et de diffusion Power BI, étape par étape.</figcaption>
</figure>

## Vue d’ensemble

La chaîne compte six étapes. Chacune a un rôle précis, et c’est leur enchaînement qui transforme un rapport ponctuel en un reporting dont on peut dépendre.

![La chaîne complète : sources de données, Power BI Desktop, Power BI Service, Data Gateway, actualisation chaque jeudi, restitution aux utilisateurs](assets/images/articles/power-bi/07-chaine-complete.webp)

1. **Sources de données** : les fichiers et bases où vivent les données métier.
2. **Power BI Desktop** : la conception du rapport (préparation, modèle, mesures, visuels).
3. **Power BI Service** : la publication en ligne, dans un espace de travail partagé.
4. **On-premises Data Gateway** : le pont sécurisé entre les données locales et le cloud.
5. **Actualisation planifiée** : la mise à jour automatique, chaque jeudi à 7 h.
6. **Restitution** : la diffusion aux utilisateurs, selon leurs droits.

## 1. Rassembler les sources de données

Un rapport métier s’appuie rarement sur une seule source. Ici, trois types de données l’alimentent :

- des **fichiers Excel** (`.xlsx`), souvent tenus à la main par les équipes ;
- une **base SQL Server**, qui contient les données transactionnelles ;
- des **fichiers métiers** exportés depuis d’autres outils (CSV, extractions…).

![Fichiers Excel, base SQL et fichiers métiers alimentent Power BI Desktop](assets/images/articles/power-bi/01-sources.webp)

Le premier enjeu n’est pas technique, il est organisationnel : chaque source doit avoir un **emplacement stable**. Un fichier déplacé ou renommé suffit à faire échouer toutes les actualisations suivantes. Je privilégie donc des dossiers partagés dédiés au reporting, plutôt que des fichiers posés sur un poste personnel.

## 2. Concevoir le rapport dans Power BI Desktop

Power BI Desktop est l’atelier où le rapport prend forme. Le travail suit toujours le même ordre, du plus brut au plus visible.

![Power BI Desktop : connexion aux sources, Power Query, modélisation, mesures DAX et visuels, jusqu’au fichier Rapport.pbix](assets/images/articles/power-bi/02-desktop.webp)

### Préparer les données avec Power Query

Power Query nettoie et transforme les données avant leur chargement : définir les bons types, filtrer les lignes vides ou incohérentes, renommer les colonnes. Chaque opération est enregistrée comme une **étape appliquée**. C’est le point essentiel : la préparation devient une recette rejouée à l’identique à chaque actualisation, et non un nettoyage manuel à refaire chaque semaine.

### Modéliser en schéma en étoile

Les tables sont ensuite organisées en **schéma en étoile** : une table de faits au centre (`Ventes`), entourée de tables de dimensions (`Date`, `Produit`, `Client`, `Magasin`), reliées par des relations un-à-plusieurs.

![Éditeur Power Query, vue Modèle en schéma en étoile et mesures DAX](assets/images/articles/power-bi/02b-desktop-etapes.webp)

Ce modèle n’est pas qu’une convention : les filtres se propagent naturellement des dimensions vers les faits, les mesures restent simples, et le rapport reste performant quand le volume augmente.

### Calculer les indicateurs avec DAX

Les indicateurs sont définis comme des **mesures DAX**, calculées dynamiquement selon les filtres de l’utilisateur :

```dax
CA Total = SUM ( Ventes[Montant] )

Nb Clients = DISTINCTCOUNT ( Ventes[ClientID] )

Panier moyen = DIVIDE ( [CA Total], [Nb Clients] )
```

`Panier moyen` réutilise les deux premières mesures plutôt que de recalculer la somme : une seule définition par indicateur, donc une seule chose à corriger si la règle évolue. `DIVIDE` gère aussi le cas d’une division par zéro, là où l’opérateur `/` renverrait une erreur.

Les visuels viennent en dernier : cartes d’indicateurs, chiffre d’affaires par mois, évolution des clients. Le résultat est un fichier `.pbix`, prêt à être publié.

## 3. Publier sur Power BI Service

Depuis Power BI Desktop, le bouton **Publier** envoie le fichier `.pbix` vers Power BI Service, dans un **espace de travail** choisi au moment de la publication.

![Publication du fichier .pbix vers l’espace de travail Reporting Ventes de Power BI Service](assets/images/articles/power-bi/03-service.webp)

Deux objets apparaissent alors dans l’espace de travail :

- le **rapport**, c’est-à-dire les pages et les visuels ;
- le **modèle sémantique**, qui contient les données, les relations et les mesures.

La distinction est importante pour la suite : c’est le **modèle sémantique** que l’on actualise, et tous les rapports qui s’appuient sur lui en profitent. Je publie toujours dans un espace de travail partagé plutôt que dans « Mon espace de travail », qui reste personnel et ne permet pas une gestion propre des accès.

## 4. Connecter les données locales : la Data Gateway

Une fois publié, le rapport vit dans le cloud Microsoft. Or la base SQL et les fichiers restent sur le réseau de l’entreprise, hors de portée du service. Sans intermédiaire, aucune actualisation n’est possible.

C’est le rôle de la **On-premises Data Gateway** : un service installé sur un serveur du réseau local, qui sert de pont entre les sources et Power BI Service.

![La passerelle GW-Reporting relie la base SQL et les fichiers du réseau local à Power BI Service par une connexion chiffrée sortante](assets/images/articles/power-bi/04-gateway.webp)

La mise en place suit cinq étapes :

1. **installer** la passerelle sur un serveur toujours allumé ;
2. la **configurer** (nom, clé de récupération) et la relier au compte Power BI ;
3. **associer** chaque source de données à la passerelle ;
4. renseigner les **identifiants** d’accès aux sources ;
5. **tester** la connexion.

Un point rassure souvent les équipes informatiques : la passerelle établit une **connexion chiffrée sortante** vers le cloud. Aucun port entrant n’est ouvert sur le réseau de l’entreprise. Autre conseil tiré de l’expérience : conserver précieusement la **clé de récupération**, indispensable pour migrer ou restaurer la passerelle sur un autre serveur.

## 5. Automatiser : l’actualisation planifiée

La passerelle en place, il reste à décider **quand** les données se mettent à jour. Cela se règle dans les paramètres du modèle sémantique, sur Power BI Service.

![Actualisation planifiée chaque jeudi à 7 h : le tableau de bord se met à jour sans intervention](assets/images/articles/power-bi/05-actualisation.webp)

Ici, l’actualisation est planifiée **chaque jeudi à 7 h**, pour que les chiffres soient à jour avant la réunion hebdomadaire. Trois réglages méritent une attention particulière :

- le **fuseau horaire** de la planification, à vérifier explicitement pour éviter un décalage d’une ou deux heures ;
- les **notifications d’échec**, à activer pour être prévenu par e-mail si une actualisation ne passe pas ;
- les **limites de la licence** : avec une licence Pro, un modèle sémantique peut être actualisé jusqu’à 8 fois par jour, ce qui laisse de la marge pour un rythme hebdomadaire.

## 6. Restituer aux utilisateurs

Chaque jeudi, le rapport actualisé est consultable dans Power BI Service. Selon le public, trois modes de diffusion se complètent.

![Diffusion aux utilisateurs : partage du lien, application Power BI et abonnement e-mail](assets/images/articles/power-bi/06-restitution.webp)

- Le **partage du lien**, avec un accès contrôlé selon les droits de chacun.
- L’**application Power BI**, qui réunit plusieurs rapports pour un public donné et offre une expérience plus simple.
- L’**abonnement e-mail**, qui envoie automatiquement un aperçu du rapport après l’actualisation, pour ceux qui ne se connectent pas.

## Surveiller le maillon fragile : la passerelle

Toute la chaîne repose sur un élément discret : la passerelle. Si son service s’arrête ou si le serveur sature, l’actualisation du jeudi échoue, et l’équipe découvre des chiffres de la semaine précédente au moment de la réunion.

Pour ne plus dépendre d’une vérification manuelle, j’ai développé **[Power BI Gateway Monitor](https://github.com/JVRLC/powerbi-gateway-monitor)**, un outil de supervision en PowerShell pour le serveur Windows qui héberge la passerelle. Toutes les 15 minutes, une tâche planifiée lance trois collecteurs :

- **santé de la passerelle** : état du service `PBIEgwService`, présence du processus et mémoire utilisée ;
- **connexions à distance (RDP)** : sessions ouvertes et tentatives de connexion réussies ou échouées, utiles pour repérer une attaque par force brute ;
- **charge du serveur** : CPU, mémoire vive et espace disque libre.

Chaque collecteur ajoute une ligne horodatée (UTC, format ISO 8601) à un fichier CSV, directement exploitable dans un tableau de bord Power BI. Voici le cœur du collecteur de santé (extrait simplifié) :

```powershell
$svc  = Get-Service -Name $config.serviceName
$proc = Get-Process -Name $config.processName -ErrorAction SilentlyContinue

$isProcessRunning = $null -ne $proc
$isHealthy        = ($svc.Status -eq "Running") -and $isProcessRunning

[pscustomobject]@{
    Timestamp      = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    ServiceStatus  = $svc.Status
    ProcessRunning = $isProcessRunning
    MemoryMB       = if ($isProcessRunning) { [math]::Round(($proc | Measure-Object WorkingSet64 -Sum).Sum / 1MB, 2) } else { 0 }
    IsHealthy      = $isHealthy
} | Export-Csv -Path $csvPath -NoTypeInformation -Append -Encoding UTF8
```

Quelques choix de conception rendent l’outil robuste :

- **les collecteurs sont isolés** : si l’un échoue (par exemple faute de droits sur le journal de sécurité), les autres continuent d’enregistrer leurs mesures ;
- **la tâche s’exécute en tant que `SYSTEM`**, car la lecture du journal de sécurité Windows exige des droits élevés ;
- **le code est testable sans serveur Windows** : chaque collecteur dispose d’un jeu de tests simulés, et une intégration continue GitHub Actions vérifie le code avec PSScriptAnalyzer à chaque modification.

Le reporting ne s’arrête donc pas aux données métier : la chaîne qui les produit devient elle-même observable.

## Ce qu’il faut retenir

- Un rapport devient un reporting le jour où il est **publié, actualisé et diffusé** sans intervention manuelle.
- **Power Query** et un **modèle en étoile** rendent la préparation reproductible et le rapport durable.
- La **Data Gateway** est indispensable dès que les données restent sur le réseau de l’entreprise, et elle ne demande aucune ouverture de port entrant.
- L’**actualisation planifiée** garantit des chiffres à jour au bon moment, à condition d’activer les notifications d’échec.
- **Superviser la passerelle** évite de découvrir une panne au moment où l’on a besoin des chiffres.
