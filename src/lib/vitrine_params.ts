// Paramètres d'adresse de la vitrine (/veille?…). Module pur et sans import :
// next.config.ts s'en sert pour n'ouvrir aux moteurs que /veille sans paramètre.
export const VITRINE_PARAMS = ["q", "domaine", "niveau", "prix", "type", "coeur", "fiche"] as const;
