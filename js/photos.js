/* Photos du bandeau « Aujourd'hui », une par sport.
 * Toutes viennent d'Unsplash, sous la Licence Unsplash (usage gratuit, commercial compris, sans obligation de citer
 * l'auteur : https://unsplash.com/license). On cite quand même le photographe, par politesse.
 * Les images sont chargées depuis le serveur d'Unsplash (comme le demandent leurs règles) puis gardées
 * dans le téléphone par sw.js pour fonctionner sans réseau.
 * Ajouter un sport = ajouter une ligne ci-dessous (clé = valeur de profile.sport). */
(function () {
  const U = id => `https://images.unsplash.com/photo-${id}?w=1200&h=520&fit=crop&crop=entropy&auto=format&q=70`;
  const PHOTOS = {
    rugby: { src: U('1480099225005-2513c8947aec'), author: 'Olga Guryanova', page: 'https://unsplash.com/photos/ft7vJxwl2RY', alt: 'Joueurs de rugby en mêlée' },
    football: { src: U('1574629810360-7efbbe195018'), author: 'Emilio Garcia', page: 'https://unsplash.com/photos/AWdCgDDedH0', alt: 'Joueur de football frappant le ballon' },
    basket: { src: U('1585032083927-c7b26d6c1d07'), author: 'Markus Spiske', page: 'https://unsplash.com/photos/oPDQGXW7i40', alt: 'Match de basket' },
    hockey: { src: U('1545471977-94cac22e71ed'), author: 'Markus Spiske', page: 'https://unsplash.com/photos/XHTBZpRBoi0', alt: 'Joueurs de hockey sur glace' },
    handball: { src: U('1584196825674-e6f64590b914'), author: 'Kryštof Zajíček', page: 'https://unsplash.com/photos/YN2xypsV_cM', alt: 'Joueurs de handball en action' },
  };
  window.RC = window.RC || {};
  // Sport inconnu : photo de rugby (le seul sport proposé pour l'instant).
  window.RC.sportPhoto = sport => PHOTOS[sport] || PHOTOS.rugby;
})();
