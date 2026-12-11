# Icône et écran d'ouverture Agôn

Emblème : couronne de laurier (prix des vainqueurs des jeux grecs, l'« agôn ») autour d'un Alpha blanc à barre rouge.

```
node tools/icone/gen.js      # img/icon.svg, img/icon-maskable.svg, img/emblem.svg, img/intro.svg
node tools/icone/export.js   # icon-512.png, icon-192.png, icon-180.png, icon-maskable-512.png (Playwright)
```

- `img/emblem.svg` : écran de lancement (dans `index.html`, remplacé dès le premier affichage de l'appli).
- `img/intro.svg` : bandeau de la page d'accueil et de la page de connexion.
