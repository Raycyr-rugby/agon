/* Journal alimentaire : base d'aliments courants et lecture d'un repas écrit en texte libre.
 * Valeurs moyennes pour 100 g (énergie kcal, protéines, glucides, lipides), d'après les tables de
 * composition usuelles (Ciqual). Ce sont des estimations : les recettes et les marques varient. */
(function () {
  const _t = window.RC && window.RC.t ? window.RC.t : (x => x); // traduction (js/i18n.js)
  const RC = window.RC = window.RC || {};

  // F(alias principal | autres alias, kcal, prot, gluc, lip, portion en g, pièce en g, unités propres)
  const FOODS = [];
  function F(names, kcal, p, c, f, portion, piece, units) {
    const list = names.split('|');
    FOODS.push({ id: list[0], name: list[0], aliases: list, kcal, p, c, f, portion, piece: piece || null, units: units || {} });
  }

  // --- Pains, céréales, petit-déjeuner ---
  F('pain|pain blanc|pain mi-blanc|tartine', 265, 9, 50, 3, 60, null, { tranche: 30 });
  F('pain complet|pain aux céréales|pain noir|pain de seigle', 240, 9, 42, 3, 60, null, { tranche: 35 });
  F('baguette', 270, 9, 55, 1.5, 60, 250);
  F('pain de mie', 280, 8, 50, 5, 50, null, { tranche: 25 });
  F('tresse|zopf|brioche', 360, 9, 50, 13, 60, null, { tranche: 40 });
  F('croissant', 410, 8, 45, 21, 60, 60);
  F('pain au chocolat|petit pain au chocolat', 410, 7, 46, 21, 70, 70);
  F('muesli|birchermuesli|bircher', 370, 10, 62, 7, 50, null, { bol: 60 });
  F('granola|muesli croustillant', 450, 9, 60, 18, 50, null, { bol: 60 });
  F('flocons d avoine|avoine|porridge sec', 370, 13, 60, 7, 40, null, { bol: 50 });
  F('porridge|porridge au lait', 110, 4.5, 15, 3.5, 250, null, { bol: 300 });
  F('cereales|corn flakes|cornflakes|cereales du petit dejeuner', 380, 7, 80, 2, 40, null, { bol: 45 });
  F('pancake|crepe|crepes', 220, 6, 28, 9, 60, 50);
  F('galette de riz|galettes de riz', 380, 8, 80, 3, 9, 9);
  F('biscotte', 400, 11, 72, 6, 8, 8);
  F('lait|lait demi ecreme', 46, 3.3, 4.8, 1.6, 250, null, { bol: 250, verre: 250 });
  F('lait entier', 64, 3.2, 4.7, 3.6, 250, null, { verre: 250 });
  F('lait ecreme', 34, 3.4, 4.9, 0.1, 250, null, { verre: 250 });
  F('lait d amande|boisson amande', 20, 0.5, 2.5, 1.1, 250);
  F('lait de soja|boisson soja', 40, 3.3, 2, 2, 250);
  F('lait chocolate|chocolat chaud|cacao', 75, 3.2, 10.5, 2, 250, null, { tasse: 250, bol: 300 });
  F('yaourt|yogourt|yoghourt|yaourt nature', 60, 4, 5, 3, 125, 125);
  F('yaourt aux fruits|yogourt aux fruits', 95, 3.5, 14, 2.5, 125, 125);
  F('yaourt grec|yogourt grec', 120, 6, 4, 9, 150, 150);
  F('skyr', 63, 11, 4, 0.2, 150, 150);
  F('fromage blanc|seret', 75, 7, 4, 3, 100);
  F('fromage blanc 0|fromage blanc maigre|quark|sere maigre', 50, 7.5, 4, 0.2, 100);
  F('cottage cheese|cottage', 100, 12, 3, 4, 100);
  F('beurre', 745, 0.7, 0.6, 82, 10, null, { cs: 12, cc: 5 });
  F('margarine', 540, 0, 1, 60, 10, null, { cs: 12, cc: 5 });
  F('confiture', 250, 0.5, 60, 0, 20, null, { cs: 20, cc: 8 });
  F('miel', 320, 0.4, 80, 0, 20, null, { cs: 20, cc: 8 });
  F('pate a tartiner|nutella|pate chocolat noisette', 540, 6, 57, 31, 20, null, { cs: 20, cc: 8 });
  F('beurre de cacahuete|beurre d arachide|peanut butter', 620, 25, 14, 50, 15, null, { cs: 15, cc: 6 });
  F('sucre', 400, 0, 100, 0, 5, 5, { cs: 12, cc: 5, morceau: 5 });
  F('oeuf|oeufs|oeuf dur|oeuf au plat|oeufs brouilles|omelette', 140, 12.5, 0.7, 10, 55, 55);
  F('blanc d oeuf|blancs d oeuf', 50, 11, 0.7, 0.2, 33, 33);
  F('jus d orange|jus de fruits|jus de pomme|jus', 45, 0.7, 10, 0.1, 200);
  F('cafe|expresso|espresso', 2, 0.1, 0, 0, 150, 150);
  F('cafe au lait|latte|cappuccino|renverse', 40, 2.5, 3.5, 1.5, 200, 200);
  F('the|tisane|infusion', 1, 0, 0.2, 0, 250, 250);

  // --- Fruits ---
  F('banane', 90, 1.1, 20, 0.3, 120, 120);
  F('pomme', 54, 0.3, 12, 0.2, 150, 150);
  F('poire', 55, 0.4, 12, 0.2, 160, 160);
  F('orange|clementine|mandarine', 47, 1, 9, 0.2, 150, 150);
  F('kiwi', 60, 1, 11, 0.5, 75, 75);
  F('fraise|fraises', 33, 0.7, 6, 0.3, 150, 15);
  F('fruits rouges|myrtilles|framboises|baies', 50, 0.8, 9, 0.4, 100);
  F('raisin', 70, 0.6, 16, 0.2, 125);
  F('peche|nectarine|abricot|prune', 45, 0.9, 10, 0.2, 130, 130);
  F('ananas|mangue|melon|pasteque', 50, 0.6, 11, 0.2, 150);
  F('fruit|fruits|salade de fruits', 55, 0.7, 12, 0.2, 150, 150);
  F('compote', 70, 0.3, 16, 0.2, 100, 100);
  F('raisins secs|fruits secs|abricots secs', 290, 3, 65, 0.5, 30);
  F('datte|dattes', 280, 2.5, 66, 0.4, 30, 8);
  F('avocat', 160, 2, 2, 15, 80, 160);

  // --- Oléagineux, graines ---
  F('amandes|amande', 600, 21, 7, 52, 30, null, { poignee: 30 });
  F('noix', 690, 15, 7, 65, 30, null, { poignee: 30 });
  F('noix de cajou|cajou', 590, 18, 27, 46, 30, null, { poignee: 30 });
  F('noisettes', 650, 15, 7, 62, 30, null, { poignee: 30 });
  F('cacahuetes|arachides', 600, 25, 10, 50, 30, null, { poignee: 30 });
  F('melange de noix|mix de noix|trail mix|oleagineux', 600, 18, 15, 52, 30, null, { poignee: 30 });
  F('graines de chia|graines de lin|graines', 500, 18, 8, 35, 15, null, { cs: 12 });

  // --- Féculents (cuits sauf mention « cru ») ---
  F('riz|riz cuit|riz blanc|riz basmati|riz complet', 130, 2.7, 28, 0.3, 180, null, { assiette: 250, bol: 200 });
  F('riz cru|riz sec', 355, 7, 78, 1, 70);
  F('pates|pates cuites|spaghetti|spaghettis|penne|tagliatelles|macaronis|nouilles', 150, 5.5, 30, 0.9, 200, null, { assiette: 250, bol: 220 });
  F('pates crues|pates seches|spaghetti crus', 355, 12.5, 72, 1.5, 80);
  F('quinoa', 120, 4.4, 21, 1.9, 180, null, { assiette: 220 });
  F('semoule|couscous|boulgour', 115, 4, 23, 0.4, 180, null, { assiette: 220 });
  F('pomme de terre|pommes de terre|patate|patates|pommes vapeur|pommes de terre a l eau', 80, 2, 17, 0.1, 250, 150, { assiette: 300 });
  F('patate douce|patates douces', 86, 1.6, 20, 0.1, 200, 200);
  F('puree|puree de pommes de terre', 90, 2, 14, 3, 200, null, { assiette: 250 });
  F('frites|pommes frites|potatoes', 300, 3.5, 38, 15, 150);
  F('rosti|roesti', 170, 3, 20, 9, 200, null, { assiette: 250 });
  F('gnocchi', 150, 4, 32, 0.5, 200);
  F('polenta', 75, 1.8, 16, 0.4, 200);
  F('wrap|tortilla|pain pita|pita|galette', 300, 8, 50, 7, 60, 60);
  F('lentilles', 115, 9, 16, 0.5, 200, null, { assiette: 250 });
  F('pois chiches', 140, 8, 20, 2.5, 150);
  F('haricots rouges|haricots blancs|haricots secs|flageolets', 110, 8, 16, 0.5, 150);
  F('mais', 100, 3, 19, 1.2, 100, null, { boite: 140 });
  F('petits pois', 75, 5, 10, 0.5, 150);

  // --- Viandes, poissons, œufs, alternatives ---
  F('poulet|blanc de poulet|filet de poulet|escalope de poulet|poulet grille', 150, 30, 0, 3, 150, 150);
  F('cuisse de poulet|poulet roti|pilon', 200, 25, 0, 11, 150, 150);
  F('dinde|escalope de dinde', 140, 29, 0, 2, 150, 150);
  F('boeuf|steak|entrecote|roti de boeuf|bavette', 170, 27, 0, 7, 150, 150);
  F('steak hache|viande hachee|hache', 215, 18, 0, 15, 125, 125);
  F('steak hache 5|viande hachee maigre', 125, 21, 0, 5, 100, 100);
  F('porc|cote de porc|filet de porc|escalope de porc', 160, 28, 0, 5, 150, 150);
  F('veau|emince de veau|escalope de veau', 140, 27, 0, 3, 150, 150);
  F('agneau|gigot', 230, 25, 0, 15, 150);
  F('saucisse|saucisses|bratwurst|chipolata|merguez', 280, 14, 2, 24, 100, 100);
  F('cervelas', 260, 12, 1, 23, 100, 100);
  F('lardons|bacon', 280, 15, 1, 24, 50, null, { tranche: 15 });
  F('jambon|jambon blanc|jambon cuit', 115, 20, 1, 3.5, 40, null, { tranche: 40 });
  F('jambon cru|viande sechee|viande des grisons|bresaola', 220, 30, 0, 11, 30, null, { tranche: 15 });
  F('salami|saucisson|chorizo', 420, 23, 2, 36, 30, null, { tranche: 8 });
  F('saumon|pave de saumon|truite', 200, 22, 0, 13, 125, 125);
  F('saumon fume', 180, 22, 0, 10, 50, null, { tranche: 25 });
  F('thon|thon en boite|thon au naturel', 110, 26, 0, 1, 100, null, { boite: 110 });
  F('poisson|poisson blanc|cabillaud|colin|merlu|filet de poisson|perche', 90, 20, 0, 1, 150, 150);
  F('poisson pane|poissons panes|fish sticks', 210, 13, 18, 10, 100, 25);
  F('sardines|maquereau', 210, 22, 0, 14, 100, null, { boite: 90 });
  F('crevettes|fruits de mer', 90, 20, 0, 1, 100);
  F('tofu', 120, 13, 2, 7, 100);
  F('steak vegetal|galette vegetale|burger vegetal|haché vegetal', 200, 16, 8, 11, 100, 100);
  F('tempeh|seitan', 190, 20, 8, 9, 100);

  // --- Produits laitiers, fromages ---
  F('fromage|gruyere|comte|appenzeller|tete de moine', 400, 28, 0, 32, 30, null, { tranche: 20 });
  F('emmental', 380, 28, 0, 29, 30, null, { tranche: 20 });
  F('raclette|fromage a raclette', 350, 23, 0, 28, 200, null, { tranche: 35 });
  F('fondue|fondue moitie moitie', 260, 15, 3, 19, 250, null, { portion: 250 });
  F('mozzarella', 250, 18, 1, 19, 125, 125);
  F('feta', 265, 14, 1, 22, 40);
  F('parmesan', 400, 33, 0, 29, 10, null, { cs: 8 });
  F('camembert|brie', 290, 20, 0, 23, 30);
  F('fromage frais|cottage|ricotta|cream cheese|philadelphia', 200, 8, 3, 17, 30, null, { cs: 20 });

  // --- Légumes ---
  F('salade|salade verte|laitue|roquette', 15, 1.3, 1.5, 0.2, 80, null, { assiette: 100, bol: 100 });
  F('tomate|tomates|tomates cerises', 18, 0.9, 3, 0.2, 120, 120);
  F('concombre', 12, 0.6, 2, 0.1, 150, 300);
  F('carotte|carottes|carottes rapees', 36, 0.8, 7, 0.2, 100, 80);
  F('brocoli|brocolis|chou fleur', 30, 3, 3, 0.4, 150, null, { assiette: 200 });
  F('haricots verts', 30, 2, 4, 0.2, 150, null, { assiette: 200 });
  F('courgette|courgettes|aubergine|aubergines', 18, 1.2, 2.5, 0.3, 200, 200);
  F('epinards|epinard', 25, 3, 1, 0.5, 150);
  F('poivron|poivrons', 25, 1, 4.5, 0.3, 120, 150);
  F('champignons', 22, 3, 0.5, 0.3, 100);
  F('oignon|oignons|poireau', 35, 1.2, 7, 0.2, 60, 100);
  F('legumes|legumes verts|poelee de legumes|ratatouille|legumes grilles', 40, 1.8, 5, 1.2, 200, null, { assiette: 250 });
  F('soupe|soupe de legumes|potage|veloute', 40, 1.2, 5, 1.5, 300, null, { bol: 300, assiette: 300 });

  // --- Matières grasses, sauces ---
  F('huile|huile d olive|huile de colza', 900, 0, 0, 100, 10, null, { cs: 10, cc: 4 });
  F('vinaigrette|sauce salade', 450, 0.5, 3, 48, 15, null, { cs: 15, cc: 5 });
  F('mayonnaise|mayo', 700, 1, 2, 77, 15, null, { cs: 15, cc: 5 });
  F('ketchup', 110, 1.5, 25, 0.2, 15, null, { cs: 15, cc: 5 });
  F('moutarde', 150, 7, 5, 11, 10, null, { cs: 15, cc: 5 });
  F('sauce tomate|coulis de tomate', 50, 1.5, 7, 1.5, 100, null, { cs: 15 });
  F('sauce bolognaise|bolognaise', 110, 7, 5, 7, 150);
  F('pesto', 450, 5, 5, 45, 15, null, { cs: 15, cc: 5 });
  F('creme|creme fraiche|creme entiere', 300, 2.5, 3, 30, 15, null, { cs: 15, cc: 5 });
  F('sauce|sauce curry|sauce a la creme', 150, 2, 6, 13, 50, null, { cs: 15 });
  F('houmous|hummus', 250, 7, 14, 18, 50, null, { cs: 20 });
  F('olives', 150, 1, 1, 15, 30);
  F('cornichons|cornichon|pickles|oignons au vinaigre', 15, 0.8, 2, 0.2, 40);

  // --- Plats préparés ---
  F('pizza', 260, 11, 30, 10, 350, null, { part: 120 });
  F('burger|hamburger|cheeseburger', 250, 13, 25, 11, 220, 220);
  F('kebab|doner|durum', 230, 12, 20, 11, 350, 350);
  F('sandwich|sandwich jambon|jambon beurre|panini', 260, 12, 32, 9, 200, 200);
  F('lasagnes|lasagne|gratin', 150, 8, 13, 7, 300);
  F('sushi|sushis|maki', 150, 6, 28, 1.5, 240, 30);
  F('quiche|tarte salee', 270, 9, 19, 18, 150, null, { part: 150 });
  F('salade composee|salade cesar|poke bowl|bowl', 150, 9, 12, 7, 350);
  F('risotto', 140, 3.5, 20, 5, 300);
  F('curry|chili con carne|chili|ragout|plat mijote', 130, 9, 9, 6, 300);
  F('tacos|burrito', 220, 10, 24, 9, 250, 250);

  // --- Collations, desserts ---
  F('barre de cereales|barre cereales|barre muesli', 400, 6, 68, 12, 25, 25);
  F('barre proteinee|barre de proteines|protein bar', 360, 30, 35, 12, 60, 60);
  F('whey|proteine en poudre|shake proteine|shaker|proteines', 380, 75, 8, 6, 30, null, { dose: 30, scoop: 30, cs: 10 });
  F('chocolat|chocolat noir', 550, 7, 45, 38, 20, null, { carre: 5, tablette: 100 });
  F('chocolat au lait', 540, 7, 58, 31, 20, null, { carre: 5, tablette: 100 });
  F('biscuits|biscuit|cookies|cookie', 470, 6, 68, 19, 30, 10);
  F('gateau|cake|muffin|tarte|tarte aux fruits', 380, 5, 50, 18, 80, null, { part: 80 });
  F('glace|creme glacee|sorbet', 200, 3.5, 25, 10, 100, null, { boule: 50 });
  F('chips', 540, 6, 50, 34, 45, null, { paquet: 45 });
  F('bonbons|gummies', 340, 5, 77, 0.2, 30);
  F('gel energetique|gel', 260, 0, 65, 0, 40, 40);
  F('pain d epices', 330, 4, 75, 2, 30, null, { tranche: 25 });

  // --- Boissons ---
  F('eau|eau gazeuse|eau minerale', 0, 0, 0, 0, 250);
  F('boisson sportive|boisson isotonique|isostar|gatorade|powerade', 25, 0, 6, 0, 500, null, { bouteille: 500 });
  F('soda|coca|coca cola|limonade|ice tea|the froid', 42, 0, 10.6, 0, 330, null, { canette: 330, bouteille: 500 });
  F('boisson energisante|red bull|energy drink', 46, 0, 11, 0, 250, null, { canette: 250 });
  F('smoothie', 55, 0.8, 12, 0.3, 250);
  F('biere|bieres', 43, 0.4, 3.5, 0, 330, null, { verre: 330, chope: 500, pinte: 500 });
  F('vin|vin rouge|vin blanc|rose', 85, 0.1, 2.6, 0, 125, null, { verre: 125 });

  // Noms anglais (js/i18n/en-foods.js) : ajoutés aux alias, le premier devient le nom affiché en anglais.
  const EN_NAMES = RC.FOODS_EN || {};
  FOODS.forEach(f => { const en = EN_NAMES[f.id]; if (en) { const list = en.split('|'); f.nameEn = list[0]; f.aliases = f.aliases.concat(list); } });
  const isEn = () => !!(RC.i18n && RC.i18n.lang === 'en');
  const label = f => (isEn() && f.nameEn) || f.name;

  /* ---------- Lecture du texte (français ou anglais) ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, ' ').replace(/[^a-z0-9.,/½ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const sing = w => (w.length > 3 ? w.replace(/(s|x)$/, '') : w);
  const key = s => norm(s).split(' ').map(sing).join(' ');

  const ALIASES = [];
  FOODS.forEach(f => f.aliases.forEach(a => ALIASES.push({ k: key(a), food: f })));
  ALIASES.sort((a, b) => b.k.length - a.k.length); // l'alias le plus long gagne (« pates crues » avant « pates »)
  const BY_ID = Object.fromEntries(FOODS.map(f => [f.id, f]));

  // Produits scannés par l'utilisateur (Open Food Facts). Reconnus en priorité, par leur nom exact.
  let PRODUCT_ALIASES = [];
  function setProducts(list) {
    PRODUCT_ALIASES = (list || []).filter(x => x && x.label).map(x => {
      const portion = x.serving || 100, units = { portion };
      if (x.pack) units.paquet = x.pack;
      const food = { id: 'p:' + x.code, name: x.label, aliases: [x.label], kcal: x.kcal || 0, p: x.p || 0, c: x.c || 0, f: x.f || 0, portion, piece: x.serving || null, units, product: true };
      return { k: key(x.label), food };
    }).filter(a => a.k).sort((a, b) => b.k.length - a.k.length);
  }

  const NUM_WORDS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, demi: 0.5, demie: 0.5, quart: 0.25, '½': 0.5,
    a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5, quarter: 0.25 };
  // Unités : [écritures possibles (normalisées, au singulier), nom interne, grammes par défaut (null = portion ou pièce de l'aliment)]
  const UNITS = [
    [['cuillere a soupe', 'cuilleres a soupe', 'c a soupe', 'c. a s', 'c.a.s', 'cas', 'cs', 'cuillere', 'tablespoon', 'tbsp', 'tbs'], 'cs', 15],
    [['cuillere a cafe', 'cuilleres a cafe', 'c a cafe', 'c. a c', 'c.a.c', 'cac', 'cc', 'teaspoon', 'tsp'], 'cc', 5],
    [['kilo', 'kg'], 'kg', 1000], [['gramme', 'gr', 'g', 'gram'], 'g', 1],
    [['ml'], 'ml', 1], [['cl'], 'cl', 10], [['dl'], 'dl', 100], [['litre', 'l', 'liter'], 'l', 1000],
    [['ounce', 'oz'], 'oz', 28], [['pound', 'lb'], 'lb', 454],
    [['tranche', 'slice'], 'tranche', 30], [['bol', 'bowl'], 'bol', 250], [['verre', 'glass', 'glasse'], 'verre', 200], [['tasse', 'cup', 'mug'], 'tasse', 150],
    [['assiette', 'plate', 'plateful'], 'assiette', 250], [['poignee', 'handful'], 'poignee', 30], [['portion', 'serving'], 'portion', null],
    [['pot', 'tub'], 'pot', 125], [['canette', 'can'], 'canette', 330], [['bouteille', 'bottle'], 'bouteille', 500], [['boite', 'tin', 'box'], 'boite', 120],
    [['part'], 'part', null], [['piece', 'unite'], 'piece', null], [['carre', 'square'], 'carre', 5], [['boule'], 'boule', 50],
    [['dose', 'scoop', 'mesure'], 'dose', 30], [['morceau', 'chunk'], 'morceau', 5], [['paquet', 'sachet', 'packet', 'pack', 'bag'], 'paquet', 45],
    [['tablette', 'bar'], 'tablette', 100], [['chope', 'pinte', 'pint'], 'chope', 500],
  ];
  const UNIT_FORMS = [];
  UNITS.forEach(([forms, id, g]) => forms.forEach(f => UNIT_FORMS.push({ f: key(f), id, g })));
  UNIT_FORMS.sort((a, b) => b.f.length - a.f.length);
  const SIZES = { petit: 0.7, petite: 0.7, grand: 1.4, grande: 1.4, gros: 1.4, grosse: 1.4, demi: 0.5, small: 0.7, large: 1.4, big: 1.4 };

  function toNum(s) {
    if (s == null) return null;
    if (NUM_WORDS[s] != null) return NUM_WORDS[s];
    if (/^\d+\/\d+$/.test(s)) { const [a, b] = s.split('/').map(Number); return b ? a / b : null; }
    const n = Number(String(s).replace(',', '.'));
    return isNaN(n) ? null : n;
  }

  // Tous les aliments d'un texte, dans l'ordre d'apparition (« pâtes bolognaise » = pâtes + sauce).
  function findFoods(text) {
    let k = ' ' + key(text) + ' ';
    const found = [];
    for (const a of PRODUCT_ALIASES.concat(ALIASES)) {
      const i = k.indexOf(' ' + a.k + ' ');
      if (i < 0 || found.some(x => x.food === a.food)) continue;
      found.push({ food: a.food, pos: i });
      k = k.slice(0, i + 1) + '#'.repeat(a.k.length) + k.slice(i + 1 + a.k.length); // masquer la partie reconnue
    }
    return found.sort((a, b) => a.pos - b.pos).map(x => x.food);
  }

  // Un élément de repas : « 2 œufs », « 150 g de riz », « une grosse banane », « riz 200g », « 1 cs d'huile ».
  function parseItem(raw) {
    let t = key(raw);
    if (!t) return [];
    let qty = null, unit = null, factor = 1;
    const words = t.split(' ');
    const isNum = w => /^(\d+([.,]\d+)?|\d+\/\d+|½)$/.test(w) || NUM_WORDS[w] != null;
    if (words.length && isNum(words[0])) {
      qty = toNum(words.shift());
      if (words.length && (words[0] === 'demi' || words[0] === 'demie')) { qty = (qty || 1) * 0.5; words.shift(); }
      else if (words.length && words[0] === 'et' && words[1] === 'demi') { qty += 0.5; words.splice(0, 2); }
      else if (words[0] === 'and' && words[1] === 'a' && words[2] === 'half') { qty += 0.5; words.splice(0, 3); } // « 1 and a half »
      else if ((words[0] === 'a' || words[0] === 'an') && NUM_WORDS[words[1]] < 1) { qty *= NUM_WORDS[words[1]]; words.splice(0, 2); } // « half a »
    }
    // « 150g » collé
    if (qty == null && words.length && /^\d+([.,]\d+)?[a-z]+$/.test(words[0])) {
      const m = /^(\d+(?:[.,]\d+)?)([a-z]+)$/.exec(words[0]); qty = toNum(m[1]); words[0] = m[2];
    }
    // Taille avant l'unité ou l'aliment : « une grosse part », « un petit bol ».
    while (words.length && SIZES[words[0]] && words[0] !== 'demi') factor *= SIZES[words.shift()];
    let rest = words.join(' ');
    const takeUnit = () => {
      for (const u of UNIT_FORMS) {
        if (rest === u.f || rest.startsWith(u.f + ' ')) { unit = u; rest = rest.slice(u.f.length).trim(); return true; }
      }
      return false;
    };
    if (qty != null) takeUnit();
    // Quantité en fin de texte : « riz 200 g », « riz 200g », « raclette 4 tranches », « œufs x3 »
    if (qty == null) {
      const m = /(?:^| )(?:x ?)?(\d+(?:[.,]\d+)?) ?([a-z. ]*)$/.exec(rest);
      if (m) {
        const u = m[2].trim() ? UNIT_FORMS.find(x => x.f === m[2].trim()) : null;
        if (u || !m[2].trim()) { qty = toNum(m[1]); unit = u || null; rest = rest.slice(0, m.index).trim(); }
      }
    }
    rest = rest.replace(/^(de |du |des |d |la |le |les |l |of |the |some )+/, '');
    rest.split(' ').forEach(w => { if (SIZES[w] && w !== 'demi') factor *= SIZES[w]; });
    rest = rest.replace(/^(de |du |des |d |of )+/, '');
    const foods = findFoods(rest);
    if (!foods.length) return [{ raw: raw.trim(), unknown: true }];
    return foods.map((food, n) => build(raw, food, n === 0 ? qty : null, n === 0 ? unit : null, factor));
  }

  function build(raw, food, qty, unit, factor) {
    let grams;
    if (unit) {
      const own = food.units[unit.id];
      const per = own != null ? own : unit.g != null ? unit.g : (unit.id === 'piece' ? food.piece || food.portion : food.portion);
      grams = (qty == null ? 1 : qty) * per;
    } else if (qty != null) {
      grams = qty * (food.piece || food.portion);
    } else grams = food.portion;
    grams = Math.round(grams * factor);
    const r = x => Math.round(x * grams / 100 * 10) / 10;
    return { raw: raw.trim(), food: food.id, name: label(food), product: !!food.product, grams, kcal: Math.round(food.kcal * grams / 100), p: r(food.p), c: r(food.c), f: r(food.f) };
  }

  // Séparer un repas en éléments : virgules (pas les décimales), retours à la ligne, « et », « avec », « + ».
  const splitMeal = text => (text && text.trim()) ? text.split(/\n|;|\+|,(?!\d)| et (?!demi)| avec | & | and (?!a half)| with /i).map(s => s.trim()).filter(Boolean) : [];
  function parseMeal(text) { return splitMeal(text).flatMap(parseItem); }

  // Multiplier les quantités d'un texte de repas (plat enregistré pris en plus grande ou plus petite portion).
  // On garde l'écriture de l'utilisateur : « 2 œufs » ×1,5 → « 3 œufs », « riz 200g » ×0,5 → « riz 100g ».
  const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const NUM_RE = '(\\d+(?:[.,]\\d+)?|\\d+\\/\\d+|½|une?|deux|trois|quatre|cinq|six|sept|huit|dix|demie?|an?|one|two|three|four|five|seven|eight|nine|ten|half)';
  function scaleMeal(text, m) {
    if (!(m > 0) || m === 1) return splitMeal(text).join(', ');
    return splitMeal(text).map(chunk => {
      // « pâtes bolognaise » = deux aliments : seule la première quantité serait multipliée, on écrit chacun en grammes.
      const items = parseItem(chunk);
      if (items.length > 1 && !items.some(i => i.unknown)) return items.map(i => `${Math.round(i.grams * m)} g ${i.name}`).join(', ');
      // Chiffre collé à l'unité (« 150g ») accepté ; un mot-nombre (« une », « a ») doit être suivi d'un espace.
      const lead = new RegExp('^(?:(\\d+(?:[.,]\\d+)?|\\d+\\/\\d+|½)(?=\\s|[a-zA-Z]|$)|' + NUM_RE + '(?=\\s|$))', 'i').exec(chunk);
      if (lead) return fmt(toNum((lead[1] || lead[2]).toLowerCase()) * m) + chunk.slice(lead[0].length);
      const tail = /(^|\s)(x ?)?(\d+(?:[.,]\d+)?)(\s?[a-zA-Z.]*)$/.exec(chunk);
      if (tail) return chunk.slice(0, tail.index) + tail[1] + (tail[2] || '') + fmt(toNum(tail[3]) * m) + tail[4];
      return fmt(m) + ' ' + chunk;
    }).join(', ');
  }

  function totals(items) {
    const t = { kcal: 0, p: 0, c: 0, f: 0 };
    items.forEach(i => { if (!i.unknown) { t.kcal += i.kcal; t.p += i.p; t.c += i.c; t.f += i.f; } });
    t.p = Math.round(t.p); t.c = Math.round(t.c); t.f = Math.round(t.f);
    return t;
  }

  const MEALS = [['pdj', _t('Petit-déjeuner'), _t('2 tranches de pain complet, beurre, confiture, 1 yaourt, café')],
    ['dej', _t('Déjeuner'), _t('200 g de riz, 1 filet de poulet, légumes, 1 cs d’huile')],
    ['snack', _t('Collation'), _t('1 banane, 1 poignée d’amandes')],
    ['diner', _t('Dîner'), _t('pâtes bolognaise, salade, 1 pomme')]];

  // Besoins estimés du jour : Mifflin-St Jeor × niveau d'activité selon le type de journée.
  function targets(profile, dayType) {
    const w = Number(profile.weight) || 80, h = Number(profile.height) || 180, a = Number(profile.age) || 25;
    const bmr = 10 * w + 6.25 * h - 5 * a + (profile.sex === 'femme' ? -161 : 5);
    const pal = { repos: 1.55, entrainement: 1.8, veille: 1.65, match: 1.9 }[dayType] || 1.75;
    const kcal = Math.round(bmr * pal / 50) * 50;
    const cBy = { repos: [3, 5], entrainement: [5, 7], veille: [6, 8], match: [6, 8] }[dayType] || [5, 7];
    return {
      kcal: [Math.round(kcal * 0.9 / 50) * 50, Math.round(kcal * 1.1 / 50) * 50], kcalMid: kcal,
      p: [Math.round(w * 1.6), Math.round(w * 2.2)],
      c: [Math.round(w * cBy[0]), Math.round(w * cBy[1])],
      f: [Math.round(kcal * 0.2 / 9), Math.round(kcal * 0.35 / 9)],
    };
  }

  // Conseils sur la journée. complete = la journée est terminée (ou les 4 repas sont notés).
  // Conseils du jour : { icon, title, text, tone } (tone : ok | warn | bad) pour un affichage en fiches.
  function advice(t, tg, dayType, complete, mealsP) {
    const out = [];
    if (!t.kcal) return out;
    const fmt = n => String(Math.round(n));
    if (t.p < tg.p[0]) out.push(complete
      ? { icon: '🍗', title: `${_t('Il manque')} ${fmt(tg.p[0] - t.p)} ${_t('g de protéines')}`, text: _t('Ajoute par exemple un skyr (16 g), 2 œufs (14 g) ou 100 g de poulet (30 g).'), tone: 'bad' }
      : { icon: '🍗', title: `${_t('Encore')} ${fmt(tg.p[0] - t.p)} ${_t('g de protéines')}`, text: `${_t('Objectif :')} ${tg.p[0]} ${_t('g aujourd’hui.')}`, tone: 'warn' });
    if (mealsP) { const low = mealsP.filter(m => m.p > 0 && m.p < 20).map(m => m.label.toLowerCase()); if (low.length) out.push({ icon: '🍽️', title: `${_t('Repas léger en protéines :')} ${low.join(', ')}`, text: _t('Moins de 20 g. 20 à 40 g par repas principal aident la récupération musculaire.'), tone: 'warn' }); }
    if (dayType !== 'repos' && t.c < tg.c[0] && complete) out.push({ icon: '🍚', title: _t('Pas assez de glucides'), text: `${t.c} ${_t('g pour')} ${tg.c[0]}-${tg.c[1]} ${_t('g conseillés un jour d’entraînement ou de match. Les glucides alimentent les sprints et la récupération (riz, pâtes, pain, pommes de terre, fruits).')}`, tone: 'bad' });
    if (complete && t.kcal < tg.kcal[0] * 0.85) out.push({ icon: '🔋', title: _t('Énergie trop basse'), text: `${_t('Environ')} ${t.kcal} ${_t('kcal pour un besoin estimé de')} ${tg.kcal[0]}-${tg.kcal[1]} ${_t('kcal. Manger trop peu de façon répétée fatigue, ralentit la récupération et augmente le risque de blessure. Si ce n’est pas voulu, ajoute une collation.')}`, tone: 'bad' });
    if (complete && t.kcal > tg.kcal[1] * 1.15) out.push({ icon: '📈', title: _t('Énergie au-dessus du besoin'), text: `${_t('Environ')} ${t.kcal} ${_t('kcal pour')} ${tg.kcal[0]}-${tg.kcal[1]} ${_t('kcal estimées. Normal de temps en temps ; à surveiller si ton objectif est de perdre du poids.')}`, tone: 'warn' });
    if (t.kcal > 600 && t.f * 9 / t.kcal > 0.4) out.push({ icon: '🧈', title: _t('Beaucoup de graisses'), text: _t('Plus de 40 % de l’énergie vient des graisses. Remplace une partie (fritures, sauces, charcuterie) par des féculents ou des protéines maigres.'), tone: 'warn' });
    if (complete && !out.length) out.push({ icon: '✅', title: _t('Journée équilibrée'), text: _t('Tes apports correspondent à tes besoins. Continue comme ça.'), tone: 'ok' });
    return out;
  }

  RC.food = { label, FOODS, BY_ID, MEALS, parseMeal, parseItem, splitMeal, scaleMeal, totals, targets, advice, norm, key, setProducts };
})();
