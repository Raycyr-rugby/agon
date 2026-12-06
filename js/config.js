/* Configuration du serveur (Supabase).
 * Laisser vide : l'app fonctionne sans compte, avec les données sur le téléphone seulement.
 * supabaseKey = clé « publishable » (ou « anon ») : elle est publique par conception. La sécurité vient
 * des règles d'accès (Row Level Security) définies dans supabase/schema.sql.
 * Ne jamais mettre ici la clé « secret » ou « service_role ». */
window.AGON_CONFIG = {
  supabaseUrl: 'https://fphfkitfcphkoehmtguf.supabase.co',
  supabaseKey: 'sb_publishable_QUrCILAUywzItdvEVLPAnA_9vEs_dGk',
  contact: 'agon.app.contact@gmail.com', // adresse e-mail de contact affichée dans la politique de confidentialité
};
