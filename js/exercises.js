/* Bibliothèque d'exercices.
 * load : contrainte sur chaque zone (0 = aucune, 1 = faible, 2 = modérée, 3 = forte).
 *   s = épaule, n = cou/cervicales, k = genou, l = bas du dos, h = ischios,
 *   a = cheville, c = mollet, g = aine/adducteurs, q = quadriceps, w = poignet/main
 * equip : une des options suffit. 'salle' = salle complète, 'barre' = barre de traction,
 *   'elastique', 'terrain' = espace pour courir, 'aucun' = sans matériel.
 * rm : charge de référence (squat, bench, deadlift) et ratio pour calculer les kg.
 */
(function () {
  const L = [];
  function E(id, name, cat, equip, load, desc, cues, safety, extra) {
    L.push(Object.assign({ id, name, cat, equip, load, desc, cues, safety }, extra || {}));
  }

  /* ---------- ÉCHAUFFEMENT ---------- */
  E('ramp_bas', 'Échauffement bas du corps (RAMP)', 'echauffement', ['aucun'], {},
    '5 min de vélo ou rameur, puis mobilité des hanches (90/90, fente avec rotation), activation fessiers (pont, monster walk) et 2 séries d\'approche légères du premier exercice.',
    ['Augmenter la température, pas se fatiguer', 'Finir par quelques sauts légers'],
    'Durée : 8-10 min. Ne pas sauter cet échauffement.', { video: 'RAMP warm up rugby lower body' });
  E('ramp_haut', 'Échauffement haut du corps (RAMP)', 'echauffement', ['aucun'], {},
    '5 min de rameur ou corde, rotations thoraciques, écartés à l\'élastique, rotation externe légère, pompes contre un mur, puis séries d\'approche.',
    ['Omoplates actives', 'Amplitude sans douleur'],
    'Si l\'épaule est douloureuse, rester dans l\'amplitude sans douleur.', { video: 'shoulder warm up band rugby' });
  E('ramp_vitesse', 'Échauffement sprint (gammes)', 'echauffement', ['terrain'], { h: 1 },
    'Footing 3 min, gammes : montées de genoux, talons-fesses, A-skip, B-skip, jambes tendues, puis 3 accélérations progressives à 60-70-80 %.',
    ['Rester grand, bassin haut', 'Pied actif sous le centre de gravité'],
    'Ne jamais sprinter à fond sans ces accélérations progressives : c\'est la première protection des ischios.', { video: 'sprint warm up drills A skip B skip' });
  E('mobilite_hanches', 'Mobilité hanches 90/90', 'mobilite', ['aucun'], {},
    'Assis, jambes à 90° devant et derrière. Pivoter d\'un côté à l\'autre, puis se pencher sur la jambe avant.',
    ['Dos long', 'Respirer lentement'], 'Sans douleur au genou.', { video: '90 90 hip mobility' });
  E('mobilite_thoracique', 'Rotations thoraciques (open book)', 'mobilite', ['aucun'], {},
    'Couché sur le côté, genoux pliés. Ouvrir le bras du dessus vers l\'arrière en suivant la main des yeux.',
    ['Genoux collés au sol', 'Expirer en ouvrant'], 'Réduire l\'amplitude si l\'épaule tire.', { video: 'open book thoracic rotation' });

  /* ---------- PUISSANCE ---------- */
  E('box_jump', 'Saut sur box', 'puissance', ['salle'], { k: 2, a: 2 },
    'Saut vertical maximal vers une box, réception douce, redescendre en marchant.',
    ['Bras qui lancent le saut', 'Réception silencieuse, genoux alignés'],
    'Redescendre en marchant, pas en sautant. Qualité maximale à chaque saut.', { video: 'box jump technique' });
  E('cmj', 'Saut contre-mouvement (CMJ)', 'puissance', ['aucun'], { k: 2, a: 2 },
    'Descente rapide à quart de squat puis saut vertical maximal.',
    ['Rapide en bas', 'Extension complète hanches-genoux-chevilles'], 'Réception amortie.', { video: 'countermovement jump' });
  E('broad_jump', 'Saut en longueur sans élan', 'puissance', ['aucun'], { k: 2, a: 2, h: 1 },
    'Saut horizontal maximal pieds joints, réception stable 2 s.',
    ['Projeter les hanches vers l\'avant', 'Tenir la réception'], 'Surface non glissante.', { video: 'standing broad jump technique' });
  E('trap_bar_jump', 'Saut à la trap bar', 'puissance', ['salle'], { k: 2, a: 2, l: 1, n: 1, s: 1 },
    'Saut vertical avec une trap bar légère (20-30 % du soulevé de terre).',
    ['Dos neutre', 'Pousser le sol le plus vite possible'], 'Charge légère : la vitesse compte, pas le poids.', { video: 'trap bar jump' });
  E('mb_chest_pass', 'Lancer de médecine-ball poitrine', 'puissance', ['salle'], { s: 2, w: 1 },
    'Lancer explosif contre un mur, depuis la poitrine, en fente ou debout.',
    ['Pousser avec les jambes', 'Bras tendus en fin de lancer'], 'Ballon 3-5 kg.', { video: 'medicine ball chest pass explosive' });
  E('mb_rot_throw', 'Lancer rotatif de médecine-ball', 'puissance', ['salle'], { s: 1, l: 1 },
    'De profil au mur, rotation des hanches puis lancer explosif.',
    ['Les hanches lancent, les bras suivent', 'Pied arrière qui pivote'], 'Ballon 3-4 kg, dos neutre.', { video: 'medicine ball rotational throw' });
  E('mb_slam', 'Slam de médecine-ball', 'puissance', ['salle'], { s: 2, l: 1 },
    'Lever le ballon au-dessus de la tête puis l\'écraser au sol le plus fort possible.',
    ['Gainage fort', 'Plier les hanches à l\'impact'], 'Éviter en cas de douleur d\'épaule au-dessus de la tête.', { video: 'medicine ball slam' });
  E('plyo_pushup', 'Pompes pliométriques', 'puissance', ['aucun'], { s: 3, w: 2 },
    'Pompe explosive où les mains quittent le sol.',
    ['Corps gainé', 'Réception bras légèrement fléchis'], 'Contre-indiqué en cas de douleur d\'épaule ou de poignet.', { video: 'plyometric push up' });
  E('pogo', 'Pogos (rebonds chevilles)', 'puissance', ['aucun'], { a: 2, c: 2 },
    'Petits rebonds rapides, genoux presque tendus, contact au sol très court.',
    ['Chevilles raides', 'Sol = plaque chaude'], 'Arrêter si douleur au tendon d\'Achille.', { video: 'pogo jumps ankle stiffness' });
  E('bounds', 'Bonds alternés', 'puissance', ['terrain'], { k: 2, a: 2, h: 2 },
    'Bonds horizontaux d\'une jambe sur l\'autre sur 20-30 m.',
    ['Genou haut', 'Pied actif sous le bassin'], 'À faire frais, en début de séance.', { video: 'alternate bounding drill' });
  E('hang_power_clean', 'Épaulé en suspension (hang power clean)', 'puissance', ['salle'], { s: 2, w: 2, l: 2, k: 1, n: 1 },
    'Barre aux cuisses, extension explosive et réception en quart de squat, barre sur les épaules.',
    ['Barre près du corps', 'Extension complète avant de tirer avec les bras'],
    'Mouvement technique : à apprendre avec un coach avant de le charger.', { requiresClean: true, video: 'hang power clean technique' });
  E('kb_swing', 'Swing kettlebell', 'puissance', ['salle'], { l: 2, h: 1, s: 1, n: 1 },
    'Charnière de hanche explosive, la kettlebell monte à hauteur des épaules.',
    ['Les hanches propulsent', 'Gainage en haut'], 'Dos neutre. Pas de squat.', { video: 'kettlebell swing technique' });

  /* ---------- FORCE BAS DU CORPS ---------- */
  E('back_squat', 'Squat arrière', 'force_bas', ['salle'], { k: 2, l: 2, s: 2, n: 1, q: 2 },
    'Barre sur les trapèzes, descente au moins à la parallèle, remontée puissante.',
    ['Pieds largeur d\'épaules', 'Genoux dans l\'axe des pieds', 'Remonter vite'],
    'Rotation externe d\'épaule pour tenir la barre : à éviter si l\'épaule est douloureuse.', { rm: 'squat', ratio: 1, video: 'back squat technique' });
  E('front_squat', 'Squat avant', 'force_bas', ['salle'], { k: 2, l: 1, s: 2, w: 2, q: 2 },
    'Barre sur l\'avant des épaules, coudes hauts, buste droit.',
    ['Coudes hauts', 'Buste vertical'], 'Prise croisée possible si les poignets manquent de mobilité.', { rm: 'squat', ratio: 0.82, video: 'front squat technique' });
  E('goblet_squat', 'Squat goblet', 'force_bas', ['salle'], { k: 2, l: 1, s: 1, q: 2 },
    'Haltère ou kettlebell tenu contre la poitrine, squat profond.',
    ['Coudes entre les genoux', 'Buste fier'], 'Bonne option si le squat barre est impossible.', { rm: 'squat', ratio: 0.35, video: 'goblet squat technique' });
  E('leg_press', 'Presse à cuisses', 'force_bas', ['salle'], { k: 2, q: 2 },
    'Presse inclinée, pieds largeur de hanches, descente contrôlée à 90°.',
    ['Bas du dos collé au dossier', 'Ne pas verrouiller les genoux'], 'Sans charge sur les épaules ni le cou : idéal en cas de blessure du haut du corps.', { video: 'leg press technique' });
  E('trap_bar_dl', 'Soulevé de terre à la trap bar', 'force_bas', ['salle'], { l: 2, h: 1, k: 1, n: 1, s: 1, w: 1 },
    'Debout dans la trap bar, pousser le sol pour se relever, dos neutre.',
    ['Pousser le sol', 'Hanches et épaules montent ensemble'], 'Dos neutre. Les bras pendent : peu de contrainte sur l\'épaule.', { rm: 'deadlift', ratio: 1, video: 'trap bar deadlift technique' });
  E('rdl', 'Soulevé de terre roumain', 'force_bas', ['salle'], { h: 2, l: 2, n: 1, s: 1, w: 1 },
    'Barre le long des cuisses, hanches vers l\'arrière, genoux légèrement fléchis, jusqu\'à mi-tibia.',
    ['Hanches vers l\'arrière', 'Barre collée aux jambes'], 'Arrêter la descente quand le dos perd sa neutralité.', { rm: 'deadlift', ratio: 0.6, video: 'romanian deadlift technique' });
  E('hip_thrust', 'Hip thrust', 'force_bas', ['salle'], { l: 1 },
    'Haut du dos sur un banc, barre sur les hanches, extension complète de hanche.',
    ['Menton rentré', 'Serrer les fessiers 1 s en haut'], 'Coussin sous la barre.', { rm: 'deadlift', ratio: 0.9, video: 'barbell hip thrust technique' });
  E('rfess', 'Fente bulgare (haltères)', 'force_bas', ['salle'], { k: 2, g: 1, a: 1, s: 1, n: 1, q: 2 },
    'Pied arrière sur un banc, descente verticale, haltère dans chaque main.',
    ['Genou avant dans l\'axe', 'Buste légèrement penché'], 'Ceinture de force inutile ; préférer une charge maîtrisée.', { rm: 'squat', ratio: 0.22, perHand: true, video: 'bulgarian split squat technique' });
  E('rfess_pdc', 'Fente bulgare (poids du corps)', 'force_bas', ['aucun'], { k: 2, g: 1, a: 1, q: 2 },
    'Pied arrière sur une chaise ou un canapé. Tempo lent 3 s en descente.',
    ['Descente lente', 'Remontée rapide'], 'Ajouter un sac à dos lesté pour progresser.', { video: 'bulgarian split squat bodyweight' });
  E('step_up', 'Montée sur banc', 'force_bas', ['salle'], { k: 1, a: 1, s: 1, n: 1, q: 1 },
    'Monter sur un banc haut avec la jambe avant uniquement.',
    ['Pousser avec le talon avant', 'Pas d\'impulsion du pied arrière'], 'Banc stable.', { video: 'dumbbell step up' });
  E('sl_rdl', 'Soulevé de terre unijambe', 'force_bas', ['salle'], { h: 2, a: 1, l: 1, s: 1 },
    'Sur une jambe, haltère dans la main opposée, charnière de hanche.',
    ['Bassin parallèle au sol', 'Jambe arrière dans l\'axe du dos'], 'Commencer léger : l\'équilibre limite d\'abord.', { video: 'single leg romanian deadlift' });
  E('sl_squat_box', 'Squat unijambe sur box', 'force_bas', ['aucun'], { k: 2, a: 1, q: 2 },
    'S\'asseoir sur une chaise sur une jambe, puis se relever.',
    ['Genou dans l\'axe', 'Contrôle 3 s en descente'], 'Monter la hauteur du support si nécessaire.', { video: 'single leg box squat' });
  E('sl_glute_bridge', 'Pont fessier unijambe', 'force_bas', ['aucun'], { l: 1, h: 1 },
    'Couché sur le dos, un pied au sol, monter le bassin.',
    ['Pousser dans le talon', 'Bassin à plat'], 'Peu de contraintes : utile en rééducation.', { video: 'single leg glute bridge' });

  /* ---------- PRÉVENTION BAS DU CORPS ---------- */
  E('nordic', 'Nordic hamstring', 'prevention', ['aucun'], { h: 3, k: 1 },
    'À genoux, chevilles bloquées par un partenaire ou un support. Descendre le plus lentement possible vers l\'avant, se rattraper avec les mains.',
    ['Hanches tendues, corps droit', 'Freiner le plus longtemps possible'],
    'Exercice avec la meilleure preuve contre les lésions des ischios. Courbatures fortes au début : commencer à 2 × 4. Pas le jour avant un match.', { video: 'nordic hamstring curl technique' });
  E('ham_iso_bridge', 'Pont ischios isométrique', 'prevention', ['aucun'], { h: 1 },
    'Talons sur une chaise, genoux légèrement fléchis, tenir le bassin haut.',
    ['Pousser les talons vers le bas', 'Respirer'], 'Option sûre pour garder de la charge sur les ischios.', { video: 'isometric hamstring bridge' });
  E('copenhagen', 'Gainage Copenhague (levier long)', 'prevention', ['aucun'], { g: 3, k: 1 },
    'Gainage latéral, cheville du dessus sur un banc, jambe du dessous qui monte.',
    ['Corps aligné', 'Hanche haute'], 'Réduit le risque de douleur à l\'aine. Commencer en levier court.', { video: 'copenhagen adductor exercise' });
  E('copenhagen_court', 'Gainage Copenhague (levier court)', 'prevention', ['aucun'], { g: 2 },
    'Comme le Copenhague, mais genou du dessus sur le banc.',
    ['Corps aligné', 'Hanche haute'], 'Version de départ.', { video: 'short lever copenhagen plank' });
  E('adductor_squeeze', 'Serrage adducteurs isométrique', 'prevention', ['aucun'], { g: 1 },
    'Couché, genoux fléchis, ballon ou poing entre les genoux, serrer 5-10 s.',
    ['Effort progressif', 'Respirer'], 'Rester sous 3/10 de douleur.', { video: 'adductor squeeze test exercise' });
  E('calf_raise_sl', 'Mollets unijambe debout', 'prevention', ['aucun'], { c: 2, a: 1 },
    'Sur une marche, montée complète sur la pointe puis descente lente sous la marche.',
    ['Montée 1 s, descente 3 s', 'Genou tendu'], 'Ajouter un haltère pour progresser.', { video: 'single leg calf raise' });
  E('soleus_raise', 'Mollets assis (soléaire)', 'prevention', ['salle'], { c: 2 },
    'Assis, charge sur les genoux, montée sur la pointe des pieds.',
    ['Amplitude complète', 'Pause en haut'], 'Le soléaire encaisse de grosses forces en sprint.', { video: 'seated calf raise soleus' });
  E('tib_raise', 'Relevés de pointes (tibial)', 'prevention', ['aucun'], { a: 1 },
    'Dos au mur, talons à 30 cm, relever les pointes de pied.',
    ['Mouvement lent', 'Genoux tendus'], 'Protège l\'avant de la jambe et la cheville.', { video: 'tibialis raise wall' });

  E('landing_drill', 'Réceptions contrôlées (drop landing)', 'prevention', ['aucun'], { k: 1, a: 1 },
    'Descendre d’une marche ou d’une petite box et se réceptionner sur deux pieds, genoux fléchis, tenir 2 s.',
    ['Genoux au-dessus des pieds, jamais vers l’intérieur', 'Réception silencieuse', 'Hanches en arrière'],
    'Base des programmes de prévention du ligament croisé (LCA). Filmer de face pour vérifier l’axe des genoux.', { video: 'drop landing ACL prevention' });
  E('sl_hop_stick', 'Sauts unipodaux, réception tenue', 'prevention', ['aucun'], { k: 2, a: 2 },
    'Petit saut vers l’avant sur une jambe, réception sur la même jambe, tenir 2 s.',
    ['Genou dans l’axe', 'Bassin horizontal'], 'Progresser en distance puis en direction (latéral, diagonal).', { video: 'single leg hop and stick' });
  E('band_walk', 'Marche latérale élastique', 'prevention', ['elastique', 'salle'], {},
    'Élastique autour des genoux ou des chevilles, demi-squat, pas latéraux.', ['Genoux vers l’extérieur', 'Buste stable'],
    'Active le moyen fessier qui contrôle l’axe du genou.', { video: 'lateral band walk' });

  /* ---------- POUSSÉE HAUT DU CORPS ---------- */
  E('bench', 'Développé couché', 'pousse', ['salle'], { s: 2, w: 1 },
    'Barre descendue au bas des pectoraux, coudes à 45°, poussée explosive.',
    ['Omoplates serrées', 'Pieds ancrés', 'Coudes à 45°'], 'Éviter en cas de tendinopathie active de l\'épaule.', { rm: 'bench', ratio: 1, video: 'bench press technique' });
  E('floor_press', 'Développé au sol', 'pousse', ['salle'], { s: 1, w: 1 },
    'Développé couché au sol : les coudes touchent le sol, l\'amplitude est réduite.',
    ['Pause des coudes au sol', 'Poussée explosive'], 'Amplitude réduite : souvent bien toléré par l\'épaule.', { rm: 'bench', ratio: 0.85, video: 'barbell floor press' });
  E('db_bench', 'Développé couché haltères', 'pousse', ['salle'], { s: 2, w: 1 },
    'Haltères, prise neutre ou semi-neutre, descente contrôlée.',
    ['Prise neutre plus douce pour l\'épaule', 'Contrôle 2 s'], 'Prise neutre si l\'épaule est sensible.', { rm: 'bench', ratio: 0.36, perHand: true, video: 'dumbbell bench press neutral grip' });
  E('landmine_press', 'Développé landmine', 'pousse', ['salle'], { s: 1, l: 1 },
    'Barre fixée dans un coin, poussée en diagonale vers le haut, en fente ou à genoux.',
    ['Côtes rentrées', 'Pousser loin et vers le haut'], 'Trajectoire favorable pour une épaule sensible.', { video: 'landmine press half kneeling' });
  E('incline_db', 'Développé incliné haltères', 'pousse', ['salle'], { s: 2, w: 1 },
    'Banc à 30°, haltères, poussée verticale.', ['Omoplates serrées', 'Coudes sous les poignets'], 'Prise neutre si l\'épaule est sensible.', { rm: 'bench', ratio: 0.3, perHand: true, video: 'incline dumbbell press' });
  E('ohp', 'Développé militaire', 'pousse', ['salle'], { s: 3, l: 1, n: 1, w: 1 },
    'Debout, barre devant le cou, poussée verticale au-dessus de la tête.',
    ['Fessiers serrés', 'Tête qui passe sous la barre'], 'Contre-indiqué en cas de douleur d\'épaule au-dessus de la tête.', { rm: 'bench', ratio: 0.62, video: 'overhead press technique' });
  E('pushup', 'Pompes', 'pousse', ['aucun'], { s: 2, w: 2 },
    'Pompes classiques, corps gainé, poitrine jusqu\'au sol.',
    ['Corps en planche', 'Coudes à 45°'], 'Lester avec un sac à dos pour progresser.', { video: 'push up technique' });
  E('pushup_plus', 'Pompes "plus" (dentelé)', 'epaule', ['aucun'], { s: 1, w: 1 },
    'En planche ou sur les genoux, bras tendus, écarter les omoplates en fin de mouvement.',
    ['Bras restent tendus', 'Pousser le sol loin'], 'Renforce le dentelé, stabilisateur clé de l\'épaule.', { video: 'push up plus serratus' });

  /* ---------- TIRAGE HAUT DU CORPS ---------- */
  E('pullup', 'Tractions', 'tire', ['barre', 'salle'], { s: 2, w: 1, n: 1 },
    'Prise pronation, menton au-dessus de la barre, descente complète contrôlée.',
    ['Omoplates basses avant de tirer', 'Descente 2 s'], 'Ajouter du lest si plus de 10 répétitions.', { video: 'pull up technique' });
  E('chinup', 'Tractions supination', 'tire', ['barre', 'salle'], { s: 2, w: 1, n: 1 },
    'Paumes vers soi, poitrine vers la barre.', ['Gainage', 'Descente contrôlée'], 'Souvent mieux toléré que la pronation.', { video: 'chin up technique' });
  E('band_pullup', 'Tractions assistées élastique', 'tire', ['barre', 'salle'], { s: 1, w: 1 },
    'Tractions avec un élastique sous les genoux ou les pieds.', ['Amplitude complète', 'Contrôle'], 'Réduit la charge sur l\'épaule.', { video: 'band assisted pull up' });
  E('inverted_row', 'Tirage horizontal au poids du corps', 'tire', ['salle', 'barre'], { s: 1, w: 1 },
    'Sous une barre basse ou des anneaux, corps droit, tirer la poitrine vers la barre.',
    ['Corps en planche', 'Serrer les omoplates'], 'Pieds surélevés pour progresser.', { video: 'inverted row technique' });
  E('db_row', 'Rowing haltère un bras', 'tire', ['salle'], { s: 1, l: 1, w: 1 },
    'Main et genou sur un banc, tirer l\'haltère vers la hanche.',
    ['Coude vers la hanche', 'Dos plat'], 'Bien toléré par la plupart des épaules.', { rm: 'bench', ratio: 0.4, perHand: true, video: 'one arm dumbbell row' });
  E('cable_row', 'Tirage horizontal poulie', 'tire', ['salle'], { s: 1 },
    'Assis, tirer la poignée vers le nombril.', ['Poitrine haute', 'Omoplates serrées 1 s'], 'Charge modérée.', { video: 'seated cable row' });
  E('lat_pulldown', 'Tirage vertical poulie', 'tire', ['salle'], { s: 2 },
    'Tirer la barre vers le haut de la poitrine.', ['Omoplates basses', 'Pas d\'élan'], 'Prise neutre si l\'épaule est sensible.', { video: 'lat pulldown technique' });
  E('band_row', 'Tirage horizontal élastique', 'tire', ['elastique'], { s: 1 },
    'Élastique fixé à hauteur de poitrine, tirer vers soi.', ['Coudes près du corps', 'Pause 1 s'], 'Bonne option à la maison.', { video: 'resistance band row' });
  E('face_pull', 'Face pull', 'epaule', ['salle', 'elastique'], { s: 1 },
    'Corde ou élastique à hauteur du visage, tirer vers le front en écartant les mains.',
    ['Pouces vers l\'arrière', 'Coudes hauts'], 'Charge légère, mouvement lent.', { video: 'face pull technique' });
  E('band_pull_apart', 'Écartés élastique', 'epaule', ['elastique'], { s: 1 },
    'Bras tendus devant, écarter l\'élastique jusqu\'à la poitrine.', ['Omoplates serrées', 'Côtes rentrées'], 'Très léger, beaucoup de répétitions.', { video: 'band pull apart' });

  /* ---------- COU ---------- */
  E('neck_iso_manual', 'Isométriques cervicales (main)', 'cou', ['aucun'], { n: 2 },
    'Tête neutre. La main pousse contre le front, l\'arrière de la tête, puis chaque côté. Le cou résiste sans bouger.',
    ['Monter l\'effort progressivement', 'Aucun mouvement de la tête'],
    'Effort 30-70 % selon le stade. Le cou est une zone clé en rugby (plaquages, rucks).', { video: 'neck isometric exercises manual resistance' });
  E('neck_iso_band', 'Isométriques cervicales (élastique)', 'cou', ['elastique'], { n: 3 },
    'Élastique autour de la tête, s\'éloigner pour créer la tension, tenir dans les 4 directions.',
    ['Tête neutre', 'Tension progressive'], 'Seulement sans douleur et sans symptôme dans le bras.', { video: 'neck isometric band rugby' });
  E('chin_tuck', 'Rentrer le menton (chin tuck)', 'cou', ['aucun'], {},
    'Couché ou dos au mur, rentrer le menton comme pour faire un double menton, tenir 5-10 s.',
    ['Arrière de la tête allongé', 'Pas de flexion du cou'], 'Exercice doux : active les fléchisseurs profonds.', { video: 'chin tuck exercise deep neck flexors' });
  E('dnf_lift', 'Fléchisseurs profonds (tête soulevée)', 'cou', ['aucun'], { n: 1 },
    'Couché sur le dos, menton rentré, soulever la tête de 2 cm et tenir.',
    ['Menton rentré tout le temps', 'Tenir 10 s'], 'Arrêter si douleur ou vertige.', { video: 'deep neck flexor endurance exercise' });
  E('neck_mob', 'Mobilité cervicale douce', 'cou', ['aucun'], {},
    'Rotations, inclinaisons, flexion-extension lentes dans l\'amplitude sans douleur.', ['Lent', 'Respirer'], 'Pas de mouvement brusque.', { video: 'gentle neck mobility' });
  E('shrug', 'Haussements d\'épaules', 'cou', ['salle'], { n: 2, s: 1, w: 1 },
    'Haltères ou barre, monter les épaules vers les oreilles, pause 1 s.', ['Pas de rotation', 'Pause en haut'], 'Renforce les trapèzes qui protègent le cou.', { video: 'dumbbell shrug' });

  /* ---------- SANTÉ DE L'ÉPAULE ---------- */
  E('er_iso_wall', 'Rotation externe isométrique au mur', 'epaule', ['aucun'], {},
    'Coude plié à 90° contre le corps, dos de la main contre un mur (serviette entre coude et corps). Pousser vers l\'extérieur sans bouger.',
    ['Effort 30-50 %', 'Tenir 30-45 s'], 'Doit rester sous 3/10 de douleur.', { video: 'isometric external rotation shoulder wall' });
  E('abd_iso_wall', 'Abduction isométrique au mur', 'epaule', ['aucun'], {},
    'De profil au mur, bras le long du corps, pousser le coude contre le mur.', ['Effort 30-50 %', 'Épaule basse'], 'Rester sous 3/10 de douleur.', { video: 'isometric shoulder abduction wall' });
  E('scap_setting', 'Placement des omoplates', 'epaule', ['aucun'], {},
    'Debout ou couché, tirer doucement les omoplates vers l\'arrière et le bas, tenir 10 s.', ['Pas de crispation', 'Cou relâché'], 'Base de toute rééducation d\'épaule.', { video: 'scapular setting exercise' });
  E('er_band_side', 'Rotation externe élastique (coude au corps)', 'epaule', ['elastique', 'salle'], { s: 1 },
    'Élastique à hauteur du coude, coude contre le corps, tourner l\'avant-bras vers l\'extérieur.',
    ['Serviette sous le coude', 'Retour lent 3 s'], 'Charge légère, rester sous 3/10 de douleur.', { video: 'band external rotation elbow at side' });
  E('er_sidelying', 'Rotation externe couché sur le côté', 'epaule', ['salle', 'aucun'], { s: 1 },
    'Couché sur le côté, coude contre le corps, petit haltère (ou bouteille), rotation vers le haut.',
    ['Mouvement lent', 'Coude fixe'], 'Exercice de base de la coiffe des rotateurs.', { video: 'side lying external rotation' });
  E('prone_ytw', 'Y-T-W couché', 'epaule', ['aucun'], { s: 1 },
    'Couché sur le ventre, bras en Y, puis T, puis W, pouces vers le haut.', ['Omoplates d\'abord', 'Tenir 2 s'], 'Sans charge au début.', { video: 'prone Y T W exercise' });
  E('wall_slide', 'Glissés au mur (dentelé)', 'epaule', ['aucun'], { s: 1 },
    'Avant-bras contre un mur, glisser vers le haut en poussant le mur.', ['Côtes rentrées', 'Omoplates qui s\'écartent'], 'Monter seulement dans l\'amplitude sans douleur.', { video: 'serratus wall slide' });
  E('er_9090_band', 'Rotation externe 90/90 élastique', 'epaule', ['elastique', 'salle'], { s: 2 },
    'Bras à 90° d\'abduction, coude à 90°, rotation externe contre l\'élastique.', ['Coude à hauteur d\'épaule', 'Retour lent'], 'Position de plaquage : étape de réathlétisation.', { video: '90 90 external rotation band' });
  E('er_eccentric', 'Rotation externe excentrique', 'epaule', ['salle', 'elastique'], { s: 2 },
    'Monter avec l\'aide de l\'autre main, descendre seul en 4 s.', ['Descente très lente'], 'Stade de réathlétisation ou de prévention.', { video: 'eccentric external rotation shoulder' });
  E('kb_bottoms_up', 'Port de kettlebell à l\'envers', 'epaule', ['salle'], { s: 2, w: 2 },
    'Kettlebell tenue base vers le haut, bras à 90°, marcher 20 m.', ['Poignet droit', 'Serrer fort la poignée'], 'Stabilité réflexe de l\'épaule.', { video: 'bottoms up kettlebell carry' });
  E('ball_wall', 'Dribbles de ballon au mur', 'epaule', ['salle'], { s: 2 },
    'Bras tendu, petit ballon contre le mur, dribbles rapides 20-30 s.', ['Épaule basse', 'Rythme rapide'], 'Stabilité dynamique avant le retour au contact.', { video: 'shoulder ball wall dribble' });
  E('bear_crawl', 'Marche de l\'ours', 'epaule', ['aucun'], { s: 2, w: 2 },
    'À quatre pattes, genoux à 2 cm du sol, avancer 10-15 m.', ['Dos plat', 'Pas lents'], 'Charge de l\'épaule en appui : préparation au contact.', { video: 'bear crawl exercise' });

  /* ---------- GAINAGE ---------- */
  E('pallof', 'Pallof press', 'gainage', ['salle', 'elastique'], { l: 1 },
    'De profil à une poulie ou un élastique, pousser les mains devant soi sans tourner.', ['Résister à la rotation', 'Fessiers serrés'], 'Anti-rotation : base du gainage rugby.', { video: 'pallof press' });
  E('dead_bug', 'Dead bug', 'gainage', ['aucun'], {},
    'Sur le dos, bras et jambes en l\'air, allonger bras et jambe opposés sans creuser le dos.', ['Bas du dos au sol', 'Expirer en allongeant'], 'Sans risque pour le dos.', { video: 'dead bug exercise' });
  E('side_plank', 'Gainage latéral', 'gainage', ['aucun'], { s: 1, g: 1 },
    'Sur un avant-bras, corps aligné, hanches hautes.', ['Corps droit', 'Respirer'], 'Version genoux si l\'épaule est douloureuse.', { video: 'side plank' });
  E('suitcase_carry', 'Marche valise (une main)', 'gainage', ['salle'], { l: 1, s: 1, n: 1, w: 1 },
    'Haltère lourd dans une main, marcher 20-30 m sans pencher.', ['Épaules horizontales', 'Pas courts'], 'Charge modérée sur le trapèze.', { video: 'suitcase carry' });
  E('bird_dog', 'Bird dog', 'gainage', ['aucun'], {},
    'À quatre pattes, allonger bras et jambe opposés, tenir 5 s.', ['Bassin stable', 'Dos plat'], 'Très doux pour le dos.', { video: 'bird dog exercise' });

  /* ---------- VITESSE ---------- */
  E('accel_10', 'Accélérations 10 m', 'vitesse', ['terrain'], { h: 2, a: 1, c: 1 },
    'Départ 3 appuis ou couché, sprint maximal sur 10 m. Récupération complète.', ['Inclinaison du corps', 'Pousser fort, pas courir vite'], 'Récupération 1-2 min. Arrêter si la vitesse baisse.', { video: 'rugby acceleration drills 10m' });
  E('accel_20', 'Accélérations 20 m', 'vitesse', ['terrain'], { h: 2, a: 1, c: 1 },
    'Sprint maximal sur 20 m depuis l\'arrêt.', ['Bras puissants', 'Se redresser progressivement'], 'Récupération 2 min.', { video: 'acceleration sprint technique' });
  E('flying_20', 'Sprint lancé 20 m (vitesse max)', 'vitesse', ['terrain'], { h: 3, a: 1, c: 2 },
    '20-30 m d\'élan progressif, puis 20 m à vitesse maximale.', ['Grand et relâché', 'Pied sous le bassin'],
    'Stimulus clé pour un ailier. Exposition régulière à la vitesse max = protection des ischios. Récupération 3-4 min.', { video: 'flying 20m sprint drill' });
  E('cod_505', 'Changements de direction 505', 'vitesse', ['terrain'], { k: 2, a: 2, g: 2 },
    'Sprint 10 m, demi-tour à 180°, sprint 5 m. Alterner le pied d\'appui.', ['Abaisser le centre de gravité', 'Pied extérieur qui freine'], 'Sur surface stable. Récupération 90 s.', { video: '505 agility test drill' });
  E('sidestep', 'Crochets (feintes de course)', 'vitesse', ['terrain'], { k: 2, a: 2, g: 1 },
    'Course à 70-90 %, crochet à 45° sur un cône, réaccélération.', ['Appui large et bas', 'Réaccélérer tout de suite'], 'Spécifique ailier/centre.', { video: 'rugby sidestep drill' });
  E('sled_push', 'Poussée de traîneau', 'vitesse', ['salle'], { k: 1, a: 1, s: 1, q: 1 },
    'Pousser un traîneau sur 10-20 m, corps incliné.', ['Ligne épaule-hanche-cheville', 'Pas puissants'], 'Charge lourde = force d\'accélération.', { video: 'sled push technique' });

  /* ---------- CONDITIONNEMENT ---------- */
  E('tempo_runs', 'Courses tempo', 'conditionnement', ['terrain'], { h: 1 },
    'Courir 100 m à 70 % (≈ 16-18 s), revenir en marchant 50 m. Séries de 6-10.', ['Foulée relâchée'], 'Base aérobie sans grosse contrainte musculaire.', { video: 'tempo runs conditioning' });
  E('ift_3015', 'Intervalles 15 s / 15 s', 'conditionnement', ['terrain'], { h: 2, a: 1 },
    '15 s de course rapide (≈ 90-95 % de la VMA), 15 s de marche. Blocs de 6-8 min.', ['Vitesse régulière', 'Respirer'], 'Développe la puissance aérobie spécifique rugby.', { video: '15 15 interval running' });
  E('rhie', 'Efforts répétés haute intensité (RHIE)', 'conditionnement', ['terrain'], { h: 2, k: 1, s: 1 },
    'Sprint 20 m, plongeon au sol et relevé rapide, sprint 10 m, relevé, sprint 20 m. Répéter selon la prescription.',
    ['Se relever très vite', 'Rester bas'], 'Spécifique rugby. Pas de contact réel. Éviter le plongeon si l\'épaule est douloureuse : se mettre au sol sur les genoux.', { video: 'repeated high intensity effort rugby drill' });
  E('rsa', 'Sprints répétés 6 × 30 m', 'conditionnement', ['terrain'], { h: 3, a: 1, c: 1 },
    '6 sprints de 30 m, départ toutes les 25 s.', ['Effort maximal à chaque sprint'], 'Très exigeant pour les ischios : à éviter en cas de lésion.', { video: 'repeated sprint ability training' });
  E('bike_int', 'Intervalles vélo / assault bike', 'conditionnement', ['salle'], { k: 1 },
    '20 s très intense / 40 s facile, 8 à 12 répétitions.', ['Effort maximal sur les 20 s'], 'Peu d\'impact : idéal si une course est contre-indiquée.', { video: 'assault bike intervals' });
  E('rower_int', 'Intervalles rameur', 'conditionnement', ['salle'], { l: 1, s: 1 },
    '250 m rapides, 1 min facile, 5 à 8 répétitions.', ['Jambes - dos - bras'], 'Contrainte modérée sur le dos et l\'épaule.', { video: 'rowing machine intervals' });

  /* ---------- RÉCUPÉRATION ---------- */
  E('easy_bike', 'Vélo facile', 'recuperation', ['salle', 'aucun'], {},
    '20-30 min à intensité facile (on peut parler). Vélo d\'appartement ou extérieur.', ['Cadence souple'], 'Favorise la récupération.', { video: 'recovery bike session' });
  E('pool', 'Piscine / marche', 'recuperation', ['aucun'], {},
    '20-30 min de nage tranquille ou de marche dans l\'eau, ou marche dehors.', ['Facile'], 'Récupération active.', {});
  E('foam_roll', 'Auto-massage (rouleau)', 'recuperation', ['aucun'], {},
    '30-60 s par zone : mollets, quadriceps, fessiers, dos haut.', ['Pression modérée'], 'Ne pas rouler directement sur une zone blessée.', { video: 'foam rolling routine athletes' });
  E('mobility_flow', 'Routine de mobilité', 'recuperation', ['aucun'], {},
    'Enchaîner : chat-vache, 90/90 hanches, fente avec rotation, open book, étirement des fléchisseurs de hanche.', ['Lent', 'Respirer'], 'Sans douleur.', { video: 'mobility flow athletes' });
  E('breathing', 'Respiration lente', 'recuperation', ['aucun'], {},
    'Couché, inspirer 4 s par le nez, expirer 6-8 s. 5 min.', ['Ventre qui gonfle'], 'Aide à la récupération et au sommeil.', {});

  /* ---------- RÉÉDUCATION AUTRES ZONES ---------- */
  E('wall_sit', 'Chaise au mur (isométrique)', 'reeducation', ['aucun'], { k: 1, q: 1 },
    'Dos au mur, genoux à 60-90°, tenir 30-45 s.', ['Poids sur les talons'], 'Isométrique antalgique pour le tendon rotulien.', { video: 'wall sit isometric patellar tendon' });
  E('spanish_squat', 'Spanish squat', 'reeducation', ['elastique', 'salle'], { k: 1, q: 1 },
    'Élastique derrière les genoux fixé à un poteau, s\'asseoir en arrière, tibias verticaux, tenir 45 s.', ['Tibias verticaux', 'Buste droit'], 'Isométrique classique en cas de douleur de genou.', { video: 'spanish squat isometric' });
  E('balance_sl', 'Équilibre unipodal', 'reeducation', ['aucun'], { a: 1 },
    'Sur une jambe, 30 s, puis yeux fermés ou sur coussin.', ['Genou légèrement fléchi'], 'Proprioception de cheville et de genou.', { video: 'single leg balance ankle rehab' });
  E('calf_iso', 'Mollets isométrique', 'reeducation', ['aucun'], { c: 1, a: 1 },
    'En haut d\'une montée sur pointes, tenir 30-45 s.', ['Hauteur constante'], 'Rester sous 3/10 de douleur.', { video: 'isometric calf raise hold' });
  E('mcgill_curlup', 'Curl-up McGill', 'reeducation', ['aucun'], {},
    'Sur le dos, une jambe pliée, mains sous le bas du dos, soulever légèrement tête et épaules 10 s.', ['Pas de flexion du bas du dos'], 'Partie du "McGill big 3" pour le dos.', { video: 'mcgill curl up' });
  E('ham_slider', 'Glissés ischios (sliders)', 'reeducation', ['aucun'], { h: 2 },
    'En pont, talons sur des serviettes, allonger les jambes lentement puis revenir.', ['Bassin haut', 'Descente lente'], 'Étape avant le Nordic.', { video: 'slider hamstring curl' });

  /* Photos (img/exos/<id>_0.webp = départ, _1 = arrivée), issues de Free Exercise DB (domaine public).
   * Les exercices absents de cette banque (spécifiques rugby / kiné) affichent une icône de catégorie. */
  const PHOTOS = new Set('accel_10,accel_20,back_squat,balance_sl,band_pull_apart,band_pullup,band_walk,bench,bike_int,bounds,box_jump,broad_jump,cable_row,calf_iso,calf_raise_sl,chinup,cmj,cod_505,db_bench,db_row,dead_bug,easy_bike,er_band_side,er_sidelying,face_pull,floor_press,flying_20,foam_roll,front_squat,goblet_squat,ham_iso_bridge,ham_slider,hang_power_clean,hip_thrust,ift_3015,incline_db,inverted_row,kb_swing,landing_drill,lat_pulldown,leg_press,mb_chest_pass,mb_rot_throw,mb_slam,mobility_flow,neck_iso_band,neck_iso_manual,neck_mob,nordic,ohp,pallof,plyo_pushup,pogo,pullup,pushup,ramp_bas,ramp_haut,ramp_vitesse,rdl,rfess,rfess_pdc,rhie,rower_int,rsa,shrug,side_plank,sidestep,sl_glute_bridge,sl_hop_stick,sl_rdl,sl_squat_box,sled_push,soleus_raise,step_up,suitcase_carry,tempo_runs,trap_bar_dl'.split(','));
  L.forEach(e => { if (PHOTOS.has(e.id)) e.img = ['img/exos/' + e.id + '_0.webp', 'img/exos/' + e.id + '_1.webp']; });
  /* Pictogrammes dessinés pour Agon (img/exos/<id>_0.svg / _1.svg) et muscle ciblé, pour les exercices sans photo. */
  const PICTOS = {"copenhagen": "Adducteurs", "bird_dog": "Gainage et fessiers", "wall_sit": "Quadriceps", "bear_crawl": "Gainage", "prone_ytw": "Trapèzes inférieurs", "chin_tuck": "Fléchisseurs du cou", "mobilite_hanches": "Hanches", "mobilite_thoracique": "Dos (rotation)", "trap_bar_jump": "Explosivité des jambes", "copenhagen_court": "Adducteurs", "adductor_squeeze": "Adducteurs", "tib_raise": "Tibial antérieur", "landmine_press": "Épaule et pectoraux", "pushup_plus": "Dentelé antérieur", "band_row": "Haut du dos", "dnf_lift": "Fléchisseurs profonds du cou", "er_iso_wall": "Coiffe des rotateurs", "abd_iso_wall": "Deltoïde", "scap_setting": "Omoplates", "wall_slide": "Dentelé antérieur", "er_9090_band": "Coiffe des rotateurs", "er_eccentric": "Coiffe des rotateurs", "kb_bottoms_up": "Stabilité de l’épaule", "ball_wall": "Stabilité de l’épaule", "pool": "Récupération active", "breathing": "Respiration ventrale", "spanish_squat": "Quadriceps (genou)", "mcgill_curlup": "Abdominaux"};
  L.forEach(e => { if (PICTOS[e.id]) { e.img = ['img/exos/' + e.id + '_0.svg', 'img/exos/' + e.id + '_1.svg']; e.thumb = 'img/exos/' + e.id + '_t.svg'; e.focus = PICTOS[e.id]; } });

  const BY_ID = {};
  L.forEach(e => { BY_ID[e.id] = e; });
  window.RC = window.RC || {};
  window.RC.EXOS = L;
  window.RC.EXO = BY_ID;
})();
