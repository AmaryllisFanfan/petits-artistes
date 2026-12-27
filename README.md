# ✏️ Les Petits Artistes

Application web d'apprentissage du dessin progressif pour jeune enfant (dès 5 ans),
pensée pour développer la préhension du crayon et le graphisme, avec un mode gaucher.

## Utilisation

Ouvrir `index.html` dans un navigateur (ordinateur ou tablette). Aucune installation,
aucun serveur nécessaire : tout est dans un seul fichier.

## Fonctionnalités

- **4 personnages progressifs** : Dino le gentil 🦕, Croc le crocodile 🐊,
  Momo le monstre 👾, Ptéro le ptérodactyle 🦅 — chacun décomposé en 6 étapes
  (traits simples → courbes → cercles → assemblage).
- **Guidage à l'écran** : tracé en pointillés, point de départ vert pulsant,
  flèche de direction, modèle des étapes déjà réalisées en filigrane.
- **Mode gaucher** (activé par défaut) : les consignes s'affichent à droite,
  la main gauche dessine à gauche sans jamais les cacher. Désactivable dans les réglages.
- **Gros crayon** : trait épais plus facile à contrôler pour les petits doigts.
- **Encouragements** : félicitations à chaque étape, étoiles à chaque dessin terminé,
  confettis, messages positifs. Les étoiles sont sauvegardées (localStorage).
- **Dessin libre** : un espace de création sans contrainte.
- **7 couleurs** de crayon au choix.

## Conseils d'accompagnement

- Installer la tablette sur une table, dans le sens qui convient à l'enfant.
- Commencer par Dino ou Croc (niveau « Facile »), à raison de quelques minutes par jour.
- Valoriser l'effort plutôt que la précision : l'application celebre chaque étape.

## Personnalisation

Les personnages et leurs étapes sont définis dans le tableau `CHARACTERS`
(chaque étape = un tracé SVG + une consigne en français). Il est facile d'en ajouter.
