# Conso Linky

Application web qui suit la consommation d'électricité d'un compteur Linky, pensée pour iPhone et pour les compteurs gérés par une régie locale (hors Enedis).

- **Jour** : courbe par demi-heure, total, coût, comparaison avec un jour habituel.
- **Périodes** : semaine, mois, année, en kWh ou en euros, avec projection.
- **Habitudes** : semaine type, consommation permanente, plus gros appel, contrôle des fichiers avec le compteur.
- **Réglages** : contrat (Base ou Heures creuses, changements de prix datés), copie de sauvegarde.

Les données restent sur l'appareil : aucun serveur, aucun compte.

## D'où viennent les chiffres

- Fichiers CSV ou Excel téléchargés sur le site de la régie, ou tableau copié-collé. L'application reconnaît les colonnes et l'unité, puis montre un jour à comparer avant d'ajouter.
- Relevés lus sur l'écran du compteur. Deux relevés donnent un total exact au kWh près et servent à contrôler les fichiers.

## Précision

- Une puissance est toujours convertie en énergie selon la durée de sa tranche.
- Heure de Paris, y compris les jours de 23 h et de 25 h.
- Si le total officiel du jour est connu, la courbe est calée dessus.
- Un jour déduit de deux relevés est marqué « estimé ».
- Les prix proposés (tarif réglementé TTC du 1er août 2026) viennent de comparateurs : à vérifier sur la facture.

## Lancer

```sh
npx serve public   # n'importe quel serveur de fichiers convient
npm test
```

`wrangler.toml` permet une mise en ligne sur Cloudflare avec `npx wrangler deploy`.
