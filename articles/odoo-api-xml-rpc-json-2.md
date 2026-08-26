# Sous le capot des API externes Odoo : de XML-RPC à JSON-2

> **XML-RPC, `common`, `object`, `execute_kw`, JSON-2… Le protocole évolue, mais la vraie interface à comprendre reste l’ORM Odoo.**

Intégrer Odoo à une application externe semble simple au premier abord.

On veut récupérer un client, synchroniser un produit ou créer une commande. Techniquement, toutes ces données sont stockées dans PostgreSQL.

Alors pourquoi ne pas simplement interroger la base ?

Parce qu’une commande Odoo n’est pas seulement une ligne dans une table.

Derrière elle se trouvent des modèles, des relations, des permissions, des règles d’accès, des contraintes et des méthodes métier.

La véritable frontière d’intégration n’est donc pas PostgreSQL.

C’est **l’ORM Odoo**.

## Qu’est-ce que l’ORM Odoo ?

ORM signifie **Object-Relational Mapping**, ou mapping objet-relationnel. Autrement dit, un ORM permet d’utiliser les concepts de la programmation orientée objet pour manipuler une base de données relationnelle.

Les bases de données relationnelles reposent sur un modèle composé de tables qui peuvent être reliées entre elles. L’ORM est la couche qui fait le lien entre les objets manipulés par l’application et les données enregistrées dans PostgreSQL.

Dans Odoo, on ne travaille généralement pas directement avec une table SQL. On manipule un **modèle métier** :

```text
res.partner       → contacts et entreprises
product.product   → variantes de produits
sale.order        → commandes clients
account.move      → factures et écritures comptables
```

Chaque modèle expose des champs, des relations et des méthodes. Par exemple, l’ORM permet d’écrire :

```python
partners = env["res.partner"].search([
    ["is_company", "=", True],
])
```

Dans le code Python d’Odoo, un modèle est défini par une classe qui hérite généralement de `models.Model` :

```python
from odoo import fields, models


class ResPartner(models.Model):
    _inherit = "res.partner"

    customer_code = fields.Char()
```

Lorsque nous interrogeons un modèle, l’ORM retourne un **recordset** : une collection pouvant contenir zéro, un ou plusieurs enregistrements représentés par cette classe. Un recordset ne correspond donc pas nécessairement à une seule ligne de la base.

Depuis une application externe, nous ne manipulons pas directement ces objets Python. XML-RPC ou JSON-2 transmet à Odoo le nom du modèle, la méthode et des données sérialisées. Odoo utilise ensuite son environnement interne pour manipuler le modèle demandé :

```text
Application externe
    ↓ modèle : res.partner
    ↓ méthode : search_read
API Odoo
    ↓
env["res.partner"].search_read(...)
    ↓
Recordsets et ORM
```

L’ORM traduit ensuite cette intention en opérations adaptées à la base de données. Mais son rôle ne se limite pas à générer du SQL. Il applique également les droits d’accès, les record rules, les contraintes, les valeurs calculées et la logique métier définie par Odoo ou ses modules.

On peut donc le voir comme une interface applicative :

```text
Code métier
    ↓
Modèles et méthodes Odoo
    ↓
ORM
    ↓
PostgreSQL
```

C’est pour cette raison qu’une intégration doit passer par l’API Odoo : l’API rejoint l’ORM, alors qu’un accès SQL direct le contournerait.

```mermaid
flowchart LR
    APP["Application externe"] --> API["API Odoo"]
    API --> ORM["ORM Odoo"]
    ORM --> SECURITY["Permissions<br/>Record Rules<br/>Logique métier"]
    SECURITY --> DB[("PostgreSQL")]
```

C’est ce modèle mental qui permet de comprendre aussi bien l’API XML-RPC d’Odoo 18 que son évolution vers JSON-2 avec Odoo 19.

Dans cet article, je vais suivre un cas concret : une application Python qui doit communiquer avec Odoo pour rechercher des clients et, à terme, créer une commande.

---

## Le problème : parler à Odoo sans contourner Odoo

Prenons un besoin classique.

Une application métier doit :

1. rechercher un client ;
2. le créer s’il n’existe pas ;
3. rechercher un produit ;
4. créer une commande ;
5. ajouter ses lignes ;
6. confirmer la commande.

On pourrait imaginer :

```text
Application
    |
    v
PostgreSQL
```

Mais cette architecture court-circuite précisément la partie d’Odoo qui nous intéresse.

Une application externe devrait plutôt faire :

```text
Application
    |
    v
API externe
    |
    v
ORM Odoo
    |
    +--> res.partner
    +--> product.product
    +--> sale.order
    +--> sale.order.line
    |
    v
PostgreSQL
```

Cette distinction devient importante dès que l’on commence à manipuler autre chose que de simples données.

Par exemple, confirmer une commande ne revient pas nécessairement à faire :

```python
order.state = "sale"
```

Une méthode métier comme `action_confirm()` peut effectuer des validations et déclencher d’autres comportements.

Une bonne intégration cherche donc à **piloter Odoo**, pas à contourner Odoo.

---

## Odoo 18 : entrer dans l’ORM avec XML-RPC

Odoo 18 expose notamment son API externe à travers XML-RPC.

Côté Python, la bibliothèque standard suffit :

```python
import xmlrpc.client
```

Mais lorsque j’ai commencé à explorer cette API, deux endpoints étaient particulièrement importants à comprendre :

```text
/xmlrpc/2/common
/xmlrpc/2/object
```

Ils correspondent à deux responsabilités différentes.

```mermaid
flowchart LR
    APP["Application Python"]

    APP --> COMMON["/xmlrpc/2/common"]
    COMMON --> AUTH["authenticate()"]
    AUTH --> UID["uid"]

    APP --> OBJECT["/xmlrpc/2/object"]
    UID --> OBJECT
    OBJECT --> EXEC["execute_kw()"]
    EXEC --> ORM["ORM Odoo"]
```

Le raccourci mental est simple :

**`common` permet notamment d’établir l’identité.**

**`object` permet d’utiliser cette identité pour appeler les modèles Odoo.**

---

## `/xmlrpc/2/common` : établir l’identité

On commence par créer un proxy XML-RPC :

```python
common = xmlrpc.client.ServerProxy(
    f"{url}/xmlrpc/2/common"
)
```

Une première requête pratique consiste à vérifier que le serveur répond :

```python
version = common.version()
```

Mais l’appel réellement important est l’authentification :

```python
uid = common.authenticate(
    db,
    username,
    password,
    {}
)
```

Si l’authentification réussit, Odoo retourne l’identifiant interne de l’utilisateur.

Par exemple :

```python
uid = 2
```

Ce `uid` n’est pas un détail technique sans importance.

Il indique **au nom de quel utilisateur les futures opérations seront exécutées**.

```mermaid
sequenceDiagram
    participant App as Application
    participant Common as /xmlrpc/2/common
    participant Odoo

    App->>Common: authenticate(db, username, password, {})
    Common->>Odoo: vérifier l'identité
    Odoo-->>Common: uid
    Common-->>App: uid
```

Cela signifie également que l’utilisation de l’API ne fait pas disparaître le modèle de sécurité d’Odoo.

Les ACL, groupes et record rules restent pertinents.

C’est une propriété importante : **l’intégration entre dans Odoo avec une identité**.

---

## `/xmlrpc/2/object` : entrer dans les modèles

Une fois l’utilisateur identifié, il faut pouvoir appeler l’ORM.

On crée un deuxième proxy :

```python
models = xmlrpc.client.ServerProxy(
    f"{url}/xmlrpc/2/object"
)
```

Contrairement à ce que leurs noms pourraient laisser penser, `common` et `object` ne sont pas des modèles Odoo.

Ce sont des services XML-RPC.

Les modèles sont des objets comme :

```text
res.partner
product.product
sale.order
sale.order.line
account.move
```

Et le pont entre `/xmlrpc/2/object` et ces modèles s’appelle :

```python
execute_kw()
```

---

## `execute_kw` est plus simple qu’il n’en a l’air

Voici un appel réel :

```python
partners = models.execute_kw(
    db,
    uid,
    password,
    "res.partner",
    "search_read",
    [[
        ["is_company", "=", True]
    ]],
    {
        "fields": ["name", "email"],
        "limit": 10,
    },
)
```

Au premier regard, la signature semble assez lourde.

Mais elle devient beaucoup plus claire lorsqu’on la lit comme une phrase :

```text
database
    +
user
    +
credentials
    +
model
    +
method
    +
arguments
```

Dans notre exemple :

```text
model  = res.partner
method = search_read
```

Autrement dit :

> Exécute `search_read()` sur le modèle `res.partner` avec les droits de cet utilisateur.

Le chemin complet devient :

```mermaid
sequenceDiagram
    participant App as Application Python
    participant Object as /xmlrpc/2/object
    participant ORM as ORM Odoo
    participant DB as PostgreSQL

    App->>Object: execute_kw(..., res.partner, search_read, ...)
    Object->>ORM: res.partner.search_read(...)
    ORM->>ORM: ACL / Record Rules
    ORM->>DB: requête
    DB-->>ORM: données
    ORM-->>Object: records
    Object-->>App: résultat
```

Et c’est ici que se trouve, selon moi, le concept essentiel de toute l’API externe Odoo :

**XML-RPC n’est que le transport. `execute_kw` nous conduit vers l’ORM.**

---

## Les domaines sont plus importants que XML-RPC

Une fois `execute_kw` compris, une grande partie du travail quotidien ne concerne finalement plus XML-RPC.

Elle concerne Odoo.

Prenons ce domaine :

```python
domain = [
    ["is_company", "=", True],
    ["country_id.code", "=", "FR"],
]
```

Chaque condition suit essentiellement :

```text
field | operator | value
```

Ici, nous demandons :

> Les partenaires qui sont des entreprises et dont le pays est la France.

Nous pouvons ensuite l'utiliser avec :

```python
partners = models.execute_kw(
    db,
    uid,
    password,
    "res.partner",
    "search_read",
    [domain],
    {
        "fields": ["name", "email"],
        "limit": 50,
    },
)
```

C’est un bon exemple de la différence entre **apprendre XML-RPC** et **apprendre Odoo**.

XML-RPC transporte :

```python
[domain]
```

Mais savoir construire le bon domaine relève de la connaissance de l’ORM.

Cette connaissance survivra au changement de protocole.

---

## CRUD : une API distante qui reste très proche de l’ORM

La même mécanique permet de créer un contact :

```python
partner_id = models.execute_kw(
    db,
    uid,
    password,
    "res.partner",
    "create",
    [{
        "name": "Atelier Horizon",
        "email": "contact@atelier-horizon.test",
        "is_company": True,
    }],
)
```

Puis de le modifier :

```python
models.execute_kw(
    db,
    uid,
    password,
    "res.partner",
    "write",
    [
        [partner_id],
        {
            "phone": "+33 6 12 34 56 78",
        },
    ],
)
```

On retrouve finalement des concepts très proches de ceux utilisés directement dans l’ORM :

```text
search
read
search_read
create
write
unlink
```

Il existe également `fields_get`, particulièrement utile lorsqu’on explore une base :

```python
fields = models.execute_kw(
    db,
    uid,
    password,
    "res.partner",
    "fields_get",
    [],
    {
        "attributes": [
            "string",
            "type",
            "required",
            "readonly",
        ]
    },
)
```

Cela permet de découvrir le modèle plutôt que de supposer sa structure.

Et cette capacité devient intéressante sur une installation réelle, où les modules installés et les personnalisations peuvent faire évoluer les modèles disponibles.

---

## Le vrai niveau suivant : les relations

Lire un `res.partner` est utile pour comprendre l’API.

Mais une intégration réelle devient intéressante lorsque plusieurs modèles commencent à interagir.

Prenons une commande :

```text
sale.order
    |
    | partner_id
    v
res.partner
```

Elle possède également des lignes :

```text
sale.order
    |
    | order_line
    v
sale.order.line
    |
    | product_id
    v
product.product
```

On rencontre alors les relations fondamentales de l’ORM :

```text
Many2one
One2many
Many2many
```

À partir de ce moment, la difficulté n’est plus :

> Comment faire une requête XML-RPC ?

Elle devient :

> Quels modèles dois-je manipuler, quelles relations dois-je fournir et quelle méthode métier dois-je appeler ?

C’est exactement le type de connaissance que l’on pourra réutiliser avec JSON-2.

---

## Une intégration ne devrait pas disperser `execute_kw`

Un prototype peut appeler `execute_kw` directement partout.

Une application maintenable ne devrait probablement pas le faire.

J’isolerais le transport derrière un client :

```python
class OdooClient:
    def __init__(self, url, db, username, secret):
        self.db = db
        self.secret = secret

        self.common = xmlrpc.client.ServerProxy(
            f"{url}/xmlrpc/2/common"
        )

        self.uid = self.common.authenticate(
            db,
            username,
            secret,
            {},
        )

        if not self.uid:
            raise RuntimeError("Odoo authentication failed")

        self.models = xmlrpc.client.ServerProxy(
            f"{url}/xmlrpc/2/object"
        )

    def execute(self, model, method, args=None, kwargs=None):
        return self.models.execute_kw(
            self.db,
            self.uid,
            self.secret,
            model,
            method,
            args or [],
            kwargs or {},
        )
```

Le code métier peut alors dépendre de :

```python
odoo.execute(
    "res.partner",
    "search_read",
    [domain],
    {
        "fields": ["name", "email"],
    },
)
```

plutôt que de connaître les détails de connexion à chaque appel.

```mermaid
flowchart LR
    BUSINESS["Application métier"]
        --> CLIENT["OdooClient"]
        --> RPC["XML-RPC"]
        --> ORM["ORM Odoo"]
```

Cette abstraction devient encore plus intéressante lorsqu’on regarde l’évolution d’Odoo.

---

## Odoo 19 : JSON-2 change la couche de transport

Avec Odoo 19 apparaît la nouvelle API externe JSON-2.

L’idée devient beaucoup plus familière pour un développeur habitué aux APIs HTTP.

Au lieu de :

```text
/xmlrpc/2/object
        +
execute_kw
        +
model
        +
method
```

le modèle et la méthode sont directement représentés dans l’URL :

```text
POST /json/2/<model>/<method>
```

Par exemple :

```text
POST /json/2/res.partner/search_read
```

L’authentification évolue également.

Au lieu du schéma historique :

```text
username + password
        |
        v
   authenticate()
        |
        v
       uid
        |
        v
   execute_kw()
```

JSON-2 utilise une API key comme Bearer token :

```http
Authorization: bearer API_KEY
```

Le flux devient donc :

```mermaid
flowchart LR
    APP["Application"]
        --> HTTP["HTTP POST"]

    KEY["API Key"]
        --> HTTP

    HTTP --> ENDPOINT["/json/2/model/method"]
        --> ORM["ORM Odoo"]
        --> DB[("PostgreSQL")]
```

Le client devient plus proche des conventions HTTP modernes.

---

## Le même appel, deux transports

Prenons une lecture de partenaires.

Avec XML-RPC :

```python
models.execute_kw(
    db,
    uid,
    password,
    "res.partner",
    "read",
    [[1, 2, 3]],
    {
        "fields": ["name", "email"],
    },
)
```

Avec JSON-2, le même raisonnement devient conceptuellement :

```http
POST /json/2/res.partner/read
Authorization: bearer API_KEY
Content-Type: application/json
```

avec :

```json
{
  "ids": [1, 2, 3],
  "fields": ["name", "email"]
}
```

La différence visuelle est importante.

Mais regardons ce qui n’a pas changé :

```text
res.partner
read
ids
fields
```

C’est exactement là que l’évolution devient intéressante.

---

## Le transport change. L’ORM reste.

On peut résumer l’évolution ainsi :

```mermaid
flowchart TD
    subgraph OLD["XML-RPC"]
        XML["common / object<br/>execute_kw"]
    end

    subgraph NEW["JSON-2"]
        JSON["HTTP POST<br/>Bearer API Key<br/>/json/2/model/method"]
    end

    XML --> ORM["ORM Odoo"]
    JSON --> ORM

    ORM --> MODELS["Models"]
    ORM --> DOMAINS["Domains"]
    ORM --> RELATIONS["Relations"]
    ORM --> SECURITY["Permissions"]
    ORM --> BUSINESS["Business Methods"]
```

C’est probablement la principale leçon que je retiens de cette exploration.

Si toute notre connaissance de l’intégration est :

```python
models.execute_kw(...)
```

alors la migration paraît importante.

Mais si notre connaissance est :

```text
res.partner
sale.order
sale.order.line

domains

Many2one
One2many
Many2many

ACL
Record Rules

action_confirm()
```

alors nous avons appris quelque chose de beaucoup plus durable.

Nous avons appris **le modèle d’intégration d’Odoo**, pas seulement son protocole historique.

---

## XML-RPC vs JSON-2

| Aspect            | XML-RPC                       | JSON-2                      |
| ----------------- | ----------------------------- | --------------------------- |
| Transport         | RPC encodé en XML             | HTTP + JSON                 |
| Authentification  | `authenticate`, `uid`, secret | Bearer API Key              |
| Entrée principale | `/xmlrpc/2/object`            | `/json/2/<model>/<method>`  |
| Invocation        | `execute_kw`                  | modèle + méthode dans l’URL |
| Arguments         | positionnels + nommés         | arguments JSON nommés       |
| Couche métier     | ORM Odoo                      | ORM Odoo                    |
| Permissions       | ACL / Record Rules            | ACL / Record Rules          |
| Positionnement    | API historique                | nouvelle API depuis Odoo 19 |

Le tableau montre bien que la partie supérieure de la stack évolue.

La partie métier beaucoup moins.

---

## Une autre évolution importante : penser aux transactions

JSON-2 apporte également une conséquence architecturale intéressante.

Chaque appel `/json/2` s’exécute dans sa propre transaction.

Cela signifie qu’une intégration qui enchaîne naïvement :

```text
1. chercher
2. créer
3. mettre à jour
4. confirmer
```

doit réfléchir aux changements qui peuvent survenir entre ces appels.

Pour certaines opérations métier liées, une meilleure solution peut être d’exposer une méthode dédiée dans un module Odoo et de laisser Odoo effectuer l’ensemble de l’opération dans une même transaction.

C’est une différence importante entre :

> exposer des opérations CRUD à distance

et :

> concevoir une véritable intégration métier.

---

## Ce que je ferais en production

Le mini-projet peut rester volontairement simple.

Pour une intégration réelle, j’ajouterais rapidement plusieurs contraintes.

Les secrets seraient chargés depuis l’environnement ou un gestionnaire de secrets :

```python
import os

ODOO_URL = os.environ["ODOO_URL"]
ODOO_DB = os.environ["ODOO_DB"]
ODOO_USERNAME = os.environ["ODOO_USERNAME"]
ODOO_API_KEY = os.environ["ODOO_API_KEY"]
```

J’utiliserais également un **utilisateur technique dédié**, avec uniquement les permissions nécessaires.

Le client devrait gérer :

- les timeouts ;
- les erreurs réseau ;
- les erreurs d’authentification ;
- les erreurs d’autorisation ;
- la journalisation sans secrets ;
- les retries uniquement lorsqu’ils sont sûrs ;
- l’idempotence des écritures ;
- la limitation des champs retournés ;
- les opérations groupées pour éviter les appels N+1.

Une intégration réseau doit être conçue en partant du principe qu’un appel peut échouer.

Et surtout, une réponse perdue après un `create()` ne signifie pas nécessairement que la création a échoué.

Relancer aveuglément la requête peut créer un doublon.

Ce sont ces problèmes qui séparent rapidement un script d’intégration d’un composant de production.

---

## Le mini-projet que je veux construire

Pour rendre cette exploration concrète, je préfère utiliser le même scénario métier du début à la fin :

```mermaid
flowchart LR
    CUSTOMER["Rechercher client"]
        --> CREATE["Créer si absent"]
        --> PRODUCT["Rechercher produit"]
        --> ORDER["Créer commande"]
        --> LINES["Ajouter lignes"]
        --> CONFIRM["Confirmer"]
```

La première implémentation utilisera :

```text
Odoo 18
+
XML-RPC
```

avec un :

```text
OdooXmlRpcClient
```

Puis le même cas d’usage pourra être reproduit avec :

```text
Odoo 19+
+
JSON-2
```

et :

```text
OdooJson2Client
```

L’objectif n’est pas seulement d’obtenir deux programmes qui fonctionnent.

L’objectif est de pouvoir placer les deux implémentations côte à côte et répondre précisément à cette question :

> **Qu’est-ce qui appartient au protocole, et qu’est-ce qui appartient réellement à Odoo ?**

---

## Conclusion

Au départ, je pensais que comprendre l’API externe d’Odoo signifiait surtout comprendre `execute_kw`.

En réalité, `execute_kw` n’est qu’une porte d’entrée.

Le véritable modèle mental est :

```text
Application
    |
    v
Transport
    |
    v
Identity
    |
    v
Model
    |
    v
Method
    |
    v
ORM
    |
    +--> Permissions
    +--> Record Rules
    +--> Relations
    +--> Business Logic
    |
    v
PostgreSQL
```

Avec Odoo 18, cette porte d’entrée prend la forme de `common`, `object` et `execute_kw`.

Avec Odoo 19 et JSON-2, elle devient une API HTTP basée sur `/json/2/<model>/<method>` et des API keys.

Mais derrière les deux se trouve toujours la partie réellement importante : **l’ORM Odoo**.

C’est pourquoi je considère XML-RPC comme un bon point de départ, même dans un contexte où Odoo évolue vers JSON-2.

Apprendre uniquement XML-RPC serait apprendre une API en voie de remplacement.

Apprendre les modèles, les domaines, les relations, les permissions, les transactions et les méthodes métier à travers XML-RPC, en revanche, revient à apprendre **comment intégrer Odoo**.

Et cette connaissance reste pertinente lorsque le transport change.

**Prochaine étape : implémenter le même workflow de commande avec `OdooXmlRpcClient` et `OdooJson2Client`, puis comparer les deux architectures sur un cas réel.**
