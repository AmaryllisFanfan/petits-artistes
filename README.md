# Les Petits Artistes

Application web de **démonstration de dessin** pour jeune enfant (dès 5 ans) :
l'application **montre** chaque tracé étape par étape (crayon animé + consignes
audio en français), et l'enfant **reproduit sur papier avec un vrai crayon**.
Pensée pour développer la préhension et le graphisme, avec un mode gaucher.

## Utilisation

Ouvrir `index.html` dans un navigateur, ou utiliser la version en ligne
(GitHub Pages). Sur tablette : « Ajouter à l'écran d'accueil » pour une icône
dédiée, utilisable hors connexion après le premier chargement.

## Comment ça marche

1. L'enfant choisit un exercice.
2. L'application **démontre** le tracé : un crayon animé dessine le trait,
   avec point de départ vert et flèche de direction. La consigne est **lue à
   voix haute** (synthèse vocale française).
3. L'enfant **reproduit sur sa feuille** avec son crayon, à son rythme
   (gros boutons Lecture / Pause / Replay / Modèle complet).
4. Il appuie sur **« ✓ J'ai fait ! »** pour passer à l'étape suivante.
5. À la fin : étoiles, confettis et félicitations audio. Les étoiles sont
   sauvegardées sur l'appareil.

## Contenus

**1. Je m'échauffe (graphisme)** — progression en 6 exercices :
la pluie (lignes verticales), les étagères (horizontales), les vagues,
les bulles (ronds), les montagnes (ponts), l'escargot (spirale).

**2. Je dessine un personnage** — 14 modèles, du plus facile au plus difficile :
poisson, Creeper, maison (7 étapes), chat, champignon rigolo (7 étapes),
Peppa, mouton, chien, T-rex, crocodile, requin, P'tit Loup (8 étapes),
nature (9 étapes : soleil, nuages, arbre, chemin, fleur, feuille), monstre.

Les modèles sont dessinés d'après les images fournies par la famille,
simplifiés en tracés adaptés à un enfant de 5 ans. Les derniers-nés
(maison, champignon, P'tit Loup, nature) sont les plus fidèles et comptent
plus d'étapes, à faire à son rythme avec les boutons Pause et Replay.

## Réglages

- **Voix et sons** : active/désactive la lecture audio des consignes.
- **Mode gaucher** : consignes à droite + démonstration **en miroir**,
  dans le sens de la main gauche. Le bouton 🪞 dans le lecteur permet
  d'inverser la démonstration à tout moment.

## Personnalisation

Les exercices sont définis dans les tableaux `GRAPHISME` et `DESSINS`
(chaque étape = un tracé SVG + un texte + un audio). Des helpers
(`circlePath`, `spiralPath`, `cloudPath`…) facilitent la création de formes.
