# Roadmap — Site officiel & Écosystème Angular Tiptap Editor (`/ATE`)

Le site officiel (`projects/docs`) sert à la fois de **vitrine**, de **documentation** et de **démo vivante** : toute la documentation est versionnée en Markdown dans le repo et rendue / éditable avec `/ATE` lui-même.

---

## Architecture

- **`projects/angular-tiptap-editor`** : la librairie npm (`@flogeez/angular-tiptap-editor`).
- **`projects/docs`** : le site officiel (Accueil, Docs Markdown + directives `:::demo` / `:::callout`, Comparaison, Playground Notion).
- **`src/`** : le Playground configurateur historique (couvert par les tests Playwright existants).

---

## Étape 1 — Socle Site Officiel & Mode Lecture HTML *(Terminé)*

- [x] **Librairie — Mode lecture HTML seul (`<ate-content-viewer>`)** : affichage statique léger et SSR-safe reprenant exactement les styles typographiques de `/ATE` sans instancier ProseMirror.
- [x] **Contenu Markdown versionné + Directives** (`projects/docs/content/*.md`) :
  - Support des directives `:::callout{type="tip|info|warning"}` et `:::demo{feature="..."}`.
  - Nœuds Angular ATE dédiés (`CalloutNodeComponent`, `DocDemoNodeComponent`).
  - Aller-retour **Markdown → éditeur `/ATE` → Markdown** sans perte, y compris sur les directives (bouton *Éditer cette page* sur chaque doc).
- [x] **Pages principales** :
  - **Accueil (`/`)** : accroche (Tiptap v3, Signals, OnPush, Zoneless, Angular Nodes), `npm install`, éditeur live, 3 points forts (collage Word/Excel propre, composants Angular comme nœuds, fonctionnalités pro gratuites).
  - **Docs (`/docs/:slug`)** : pages par fonctionnalité avec démos intégrées et TOC `/ATE`.
  - **Comparaison (`/compare`)** : tableau factuel et honnête (ATE vs ngx-tiptap, CKEditor, TinyMCE).
  - **Playground (`/playground`)** : éditeur façon Notion en plein écran.
  - **Pricing** : emplacement réservé en architecture (non publié pour l'instant).
- [x] **SEO de base** : `Title`, `Meta` description et Open Graph par route.

---

## Étape 2 — SSG / Prerender & Sitemap *(Terminé)*

- [x] Ajout de `@angular/ssr` + prerender statique de toutes les routes (`/`, `/docs/*`, `/compare`, `/playground` — 12 routes statiques).
- [x] Hydratation progressive (`@defer (on idle)`) de l'éditeur interactif et des démos au-dessus du HTML statique (`<ate-content-viewer>`).
- [x] Génération automatique du `sitemap.xml`, `robots.txt` et `routes.txt` au build (`scripts/generate-docs-bundle.mjs`).
- [ ] Déploiement sur domaine dédié.

---

## Étape 3 — Enrichissement Documentation & Librairie

- [ ] Couverture complète de toutes les fonctionnalités dans `projects/docs/content/` (Tables, Paste Office, Angular Nodes, Images & Multi-select, Markdown, Slash Commands, i18n, Thèmes & Icônes, Reactive Forms, Registry).
- [ ] Nouvelles features librairie (`@Mentions`, `Find & Replace`, mode composer compact, blocs Callout/Toggle natifs).
- [ ] Offre Pro (paquet séparé) + activation de la page Pricing le moment venu.
