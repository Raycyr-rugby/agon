# Pictogrammes d’exercices

Génère les SVG des exercices sans photo (img/exos/<id>_0.svg, _1.svg, _t.svg).

```
node tools/pictos/export.js   # dessins départ / arrivée
node tools/pictos/thumbs.js   # vignettes (nécessite Playwright)
node tools/pictos/poses4.js   # planche de contrôle : tools/pictos/planche.html
```

Les poses sont dans poses3.js / poses4.js, le moteur de dessin dans gen3.js.
