# ClickBait

ClickBait est une plateforme universitaire de simulation de phishing et de sensibilisation. Elle est conçue pour un environnement de test fermé, avec des employés consentants : simuler, mesurer, former.

## Technologies

- Frontend : Angular 22
- API : Express 5 avec Node.js 22
- Base de données : PostgreSQL 16 avec Prisma
- Boîte mail de test : Mailpit
- Exécution locale : Docker Compose

## Prérequis

Installez Docker Desktop et démarrez-le avant toute commande. Git est recommandé pour récupérer le projet. Les ports locaux `4200`, `3000`, `5432`, `8025` et `1025` doivent être disponibles.

Ne partagez jamais le fichier `.env` et ne le committez jamais. Il contient notamment le secret JWT et les paramètres de la base.

## Premier démarrage

Dans le dossier du projet, créez votre fichier de configuration puis démarrez tous les services :

```powershell
Copy-Item .env.example .env
# Ouvrez ensuite .env et remplacez JWT_SECRET par une longue valeur aléatoire.
docker compose up -V --build
```

Au premier lancement, Docker crée PostgreSQL, applique les migrations Prisma, génère le client Prisma et démarre Angular, l’API et Mailpit. Laissez cette fenêtre ouverte pendant le développement.

Dans une seconde fenêtre PowerShell, ajoutez les données de démonstration :

```powershell
docker compose run --rm -e SEED_DEMO=true backend npx prisma db seed
```

Cette commande est idempotente : vous pouvez la relancer pour mettre à jour les modèles d’email et retrouver les données de démo, sans supprimer la base.

## Adresses locales et comptes de démonstration

| Service | Adresse |
|---|---|
| Application Angular | http://localhost:4200 |
| API, contrôle de santé | http://localhost:3000/api/health |
| Boîte de réception Mailpit | http://localhost:8025 |

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@clickbait.tn` | `Admin123` |
| Manager de démo | `manager@acme.tn` | `Manager123` |
| Employé de démo | `karim@acme.tn` | `Employe123` |

Les comptes Manager et Employé sont créés uniquement avec `SEED_DEMO=true`.

## Parcours de démonstration V1

1. Connectez-vous en Administrateur et créez une entreprise ainsi qu’un manager.
2. Connectez-vous en Manager, créez des départements et des employés.
3. Ouvrez **Modèles**, choisissez un scénario puis créez une campagne en brouillon.
4. Depuis **Campagnes**, lancez la campagne et ouvrez Mailpit pour consulter les emails simulés.
5. Cliquez sur le lien unique reçu : la page de sensibilisation explique les indices du phishing.
6. Connectez-vous ensuite avec un compte Employé pour consulter les formations et passer les quiz.
7. Le Manager consulte les résultats de la campagne.

## Commandes utiles

| Situation | Commande |
|---|---|
| Démarrage courant | `docker compose up -V` |
| Changement de Docker ou `package.json` | `docker compose up -V --build` |
| Redémarrer seulement l’API | `docker compose restart backend` |
| Ajouter/mettre à jour les données de démo | `docker compose run --rm -e SEED_DEMO=true backend npx prisma db seed` |
| Créer une migration après changement du schéma Prisma | `docker compose exec backend npx prisma migrate dev --name description_du_changement` |
| Explorer la base avec Prisma Studio | `docker compose exec backend npx prisma studio` |
| Voir les erreurs de l’API | `docker compose logs backend` |

Ne lancez jamais `docker compose down -v` : l’option `-v` efface le volume PostgreSQL et donc les données.

## Organisation du projet

```text
frontend/                 Application Angular
  src/app/features/       Pages par rôle et fonctionnalité
  src/app/core/           Authentification, gardes et intercepteur HTTP
backend/                  API Express
  src/routes/             Points d’entrée HTTP
  src/modules/            Contrôleurs et services métier
  prisma/schema.prisma    Modèles de données
  prisma/seed.js          Données de démonstration
```

Toutes les routes métier utilisent l’API via Angular `HttpClient`. L’intercepteur ajoute automatiquement le jeton de connexion. Les routes Manager sont protégées par le rôle `MANAGER`, celles des employés par `EMPLOYE`.

## Travail en équipe

Avant de commencer une story : `git pull`, puis créez une branche dédiée, par exemple `us23-liste-campagnes`. Vérifiez toujours les fichiers avec `git status` avant un commit. N’utilisez pas `git add .` si des fichiers inattendus apparaissent ; ne commitez jamais `.env`, `node_modules`, `dist` ou `.angular`.
