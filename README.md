# CSP-client — Portail numérique du Complexe Scolaire Protestant

Application web & PWA (React 19, TypeScript, Vite, Tailwind CSS, TanStack Query) de gestion des notes, bulletins scolaires A4 et suivi de scolarité pour les espaces **Parents**, **Enseignants** et **Administration**.

## Installation

```bash
npm ci
```

## Modes d'exécution (Démonstration vs Serveur réel Laravel)

Par défaut en développement (`npm run dev`), le mode démonstration (`VITE_USE_MOCKS=true`) est actif tant qu'aucun fichier `.env.development.local` ou `.env` ne le désactive. En production (`npm run build`), les mocks sont **désactivés par défaut**.

### Connecter le front au serveur réel local (`CSP-server`)

1. **Démarrer le backend Laravel** (depuis `CSP-server`) :
   ```bash
   php artisan migrate:fresh --force
   php artisan db:seed --class=DemoSchoolSeeder --force
   php artisan storage:link
   php artisan serve --port=8000
   ```
   Vérifiez que `CORS_ALLOWED_ORIGINS` dans `CSP-server/.env` inclut `http://localhost:5173`.

2. **Configurer le frontend en mode serveur réel** :
   Créez un fichier `.env.development.local` (ignoré par Git, sans impact sur `npm test`) à la racine de `CSP-client` :
   ```env
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   VITE_USE_MOCKS=false
   ```

3. **Lancer le frontend** :
   ```bash
   npm run dev
   ```

### Comptes de test (`DemoSchoolSeeder` sur le serveur réel)

Mot de passe commun : `Password123!`

| Profil | Identifiant (nom, email ou téléphone) | Remarque |
| :--- | :--- | :--- |
| **Administration** | `KOUASSI` / `admin@csp.bj` / `+22901000001` | Accès complet |
| **Enseignant** | `HOUNSOU` / `enseignant@csp.bj` / `+22901000002` | Classes 3ème A et 6ème A |
| **Parent** | `SOSSOU` / `parent@csp.bj` / `+22901000005` | 2 enfants (Aïcha 3ème A, Kévin 6ème A) |
| **1ère connexion** | `+22901000006` | `must_change_password=true` (changement obligatoire) |
| **Compte suspendu** | `suspended@example.com` | Retourne `403 ACCOUNT_SUSPENDED` |

## Scripts disponibles

```bash
npm run dev        # Serveur de développement Vite (port 5173)
npm run typecheck  # Vérification TypeScript (tsc --noEmit)
npm run lint       # Analyse statique Oxlint
npm test           # Suite de tests Vitest (en mode mock isolé)
npm run build      # Compilation TypeScript + build de production
```
