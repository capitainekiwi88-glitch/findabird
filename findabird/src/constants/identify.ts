// Réglages de l'écran Identifier.

export const AUTO_SAVE_SCORE = 0.6; // au-dessus de ce score, l'observation est enregistrée toute seule
export const SAME_BIRD_COOLDOWN = 30 * 1000; // mode direct : on ne réenregistre pas la même espèce avant 30 s
export const LIVE_PAUSE_MS = 500; // mode direct : pause entre deux analyses
export const MAX_CHOICES = 80; // liste de correction : on n'affiche pas les 700 espèces d'un coup
