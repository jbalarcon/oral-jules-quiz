# Oral prep — Personalised Medicine

Quiz d'entraînement pour l'oral d'anglais du Bachelor of Engineering  
**CentraleSupélec · Université Paris-Saclay · avril 2026**

Sujet : **Personalised Medicine — Precision without inequality?**

## Modes

1. **QCM rapide** — 31 questions sur les faits, chiffres et sources.
2. **Flashcards** — 30 cartes : phrases-choc à mémoriser, vocabulaire clé.
3. **Simulation jury** — 12 questions probables + chrono 90 s + réponse modèle.
4. **Récitation** — les 7 slides défilent avec chrono cumulatif vs cible 10 min.

Tout est sauvegardé en localStorage. Pas de tracking. Fonctionne hors-ligne après le premier chargement.

## Raccourcis clavier

- **Espace** — retourner une flashcard
- **1 / 2 / 3** — noter une flashcard (À revoir / Hésitant / Maîtrisée)
- **Échap** — retour à l'accueil

## Deep links

- `#quiz` — QCM
- `#flash` — flashcards
- `#jury` — simulation jury
- `#rehearse` — récitation

## Développement local

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Modifier les questions

La banque est dans `questions.js` — 4 tableaux séparés :

- `QUIZ_QUESTIONS` (QCM)
- `FLASHCARDS` (cartes)
- `JURY_QUESTIONS` (questions jury + réponses modèles)
- `REHEARSE_SLIDES` (slides de récitation)

Il suffit d'ajouter un objet respectant la même structure.

## Déploiement GitHub Pages

1. Créer un repo public.
2. Copier le contenu de ce dossier à la racine.
3. Push, puis **Settings → Pages → Source : main / (root)**.
4. L'URL est `https://<user>.github.io/<repo>/`.

## Sources des questions

- `CS_Bachelors_Recruitment_Interview-2.pdf` (énoncé jury officiel)
- `dossier-prep-oral.md` (note de préparation complète)
- `oral-avec-pres.md` (script + structure 7 slides)

## Charte

- Couleur primaire : prune Paris-Saclay `#63003C`
- Typo : Open Sans (Google Fonts)
