# Les Petits Artistes

Application web de **dessin et de jeu créatif** pour jeune enfant (dès 5 ans).
Une première activité **montre** chaque tracé étape par étape (crayon animé +
consignes audio en français), et l'enfant **reproduit sur papier avec un vrai
crayon**. Un second mode permet de dessiner des monstres, de les voir prendre
vie et de construire leur monde. Le tout est pensé pour être simple, rassurant
et utilisable seul, avec un mode gaucher pour les démonstrations.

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

## Mon monde de monstres

Ouvrir `monstres.html`, ou choisir **« Mon monde de monstres »** sur l'accueil.

1. **Dessiner** avec le crayon ou la gomme, neuf couleurs, trois tailles de
   trait et un bouton Annuler. La boîte à outils reste à droite de la feuille.
2. **Donner vie** recadre le dessin et le transforme en personnage animé. Le
   enfant peut donner un petit nom au monstre et en créer plusieurs.
3. **Explorer en 3D** la prairie ou les couloirs. Le moteur WebGL maison donne
   du relief au sol, aux murs, aux rochers et aux clôtures, sans bibliothèque
   externe. Les monstres se déplacent doucement et peuvent être glissés au
   doigt ou à la souris. Une vue 2D de secours reste disponible si WebGL est
   désactivé.
4. **Construire** un enclos en glissant un grand rectangle. Toucher son
   cadenas ouvre ou ferme la porte. Les clôtures et les portes fermées bloquent
   réellement les déplacements ; le bouton « Fermer tout » est aussi disponible.
5. **Jouer à l’arcade** en ramassant cinq étoiles dans chaque terrain. Les
   rochers sont des obstacles ; les tapis-ressorts projettent doucement les
   monstres vers un côté libre avec un « boing », sans blessure ni perte de
   points. Après le niveau, « Rejouer » replace les monstres au départ et fait
   réapparaître les étoiles.

Ce mode ne contient **ni compte, ni chat, ni publicité, ni achat, ni lien
externe, ni combat ou contenu effrayant**. Il ne fait aucune requête réseau.
Les fichiers peuvent être ouverts localement sans connexion. Les dessins, les
positions, les enclos et les étoiles sont sauvegardés dans le `localStorage` du
navigateur, sur l'appareil uniquement. La zone « Pour les grands » permet de
tout effacer.
La voix et les petits sons peuvent être coupés avec le bouton 🔊.

## Vérification

Aucune dépendance n'est nécessaire. Avec Node.js 22 ou plus récent :

```bash
node --check monstres.js
node --check monde3d.js
node --test
```

Les 23 tests couvrent les collisions, les portes ouvertes et verrouillées, les
murs et les rochers, les étoiles, les ressorts, la construction des enclos et
les conversions de coordonnées de la caméra 3D, y compris à hauteur de monstre.

Ces commandes sont aussi exécutées automatiquement par GitHub Actions sur
chaque pull request et à chaque modification de `main`. Le robot est défini
dans `.github/workflows/tests.yml` ; une coche verte indique que tout est bon.

## Réglages

- **Voix et sons** : active/désactive la lecture audio des consignes.
- **Mode gaucher** : consignes à droite + démonstration **en miroir**,
  dans le sens de la main gauche. Le bouton 🪞 dans le lecteur permet
  d'inverser la démonstration à tout moment.

## Personnalisation

Les exercices sont définis dans les tableaux `GRAPHISME` et `DESSINS`
(chaque étape = un tracé SVG + un texte + un audio). Des helpers
(`circlePath`, `spiralPath`, `cloudPath`…) facilitent la création de formes.
