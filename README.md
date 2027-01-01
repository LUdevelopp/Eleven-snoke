# SNOKE FC

Jeu de manager de football dans le navigateur, sur téléphone comme sur ordinateur. Matchs en 3D, aucune publicité, aucun achat.

**Jouer : https://ludevelopp.github.io/Eleven-snoke/**

Sur iPhone : Partager, puis « Sur l'écran d'accueil ». Le jeu s'ouvre alors en plein écran et fonctionne hors connexion.

## Ce qu'on y fait

- **Carrière** dans 18 pays, avec divisions, montées et descentes, coupes nationales et supercoupes, trois coupes d'Europe, coupes des autres continents et Coupe du Monde des clubs.
- **Sélections nationales** : qualifications, Coupe du Monde à 48 nations, Euro, coupes d'Afrique, d'Asie et d'Amérique, Ligue des Nations. Un mode « Coupe du Monde » se joue directement depuis l'accueil.
- **Match en 3D** : cinq caméras, ralentis, météo, fumigènes, consignes en direct, remplacements, causerie de mi-temps, tirs au but à jouer soi-même. Le résultat direct est toujours possible.
- **Tactique** : 13 dispositifs, postes déplaçables, trois plans de jeu, mentalité, pressing, rythme, ligne, tireurs.
- **Effectif** : entraînement par ateliers, travail individuel, centre de formation, contrats, moral, blessures, soins.
- **Marché** : enchères en salle, recherche, négociation, prêts, suivis, offres reçues.
- **Club** : stade en 3D tribune par tribune, installations, billetterie, sponsors, staff, finances, écusson et maillots.
- **Entraîneur** : niveau, compétences, succès, défis de la semaine, propositions d'autres clubs, licenciement.
- **Entre amis** : un lien suffit pour défier l'équipe de quelqu'un d'autre.

## Noms et éditeur

Les championnats suivent la structure des vrais (nombre d'équipes, montées, places européennes). Les clubs portent le nom de leur ville, avec des écussons dessinés pour le jeu, et les joueurs sont fictifs. L'éditeur (Réglages, Partie) permet de tout renommer, puis d'exporter ou d'importer un pack de noms.

## Technique

Site statique, sans étape de construction : modules JavaScript, three.js, IndexedDB pour les sauvegardes. Pour le lancer chez soi :

```
npm start
```

Les tests simulent des matchs, des saisons et des carrières complètes :

```
npm test
```

| Dossier | Contenu |
| --- | --- |
| `js/core` | Monde, joueurs, moteur de match, compétitions, club, marché |
| `js/match` | Stade, joueurs, mise en scène et caméras 3D |
| `js/ui` | Écrans, match, sons, dessins |
| `tests` | Simulations |

## Licences des éléments tiers

three.js (MIT), icônes Lucide (ISC), drapeaux circle-flags (MIT), polices Big Shoulders Display et Sofia Sans (SIL OFL 1.1).
