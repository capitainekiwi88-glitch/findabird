import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getBadges, getBirdsById, getChallenges } from '@/lib/data/catalog';
import { getObservations, getProfile } from '@/lib/data/user-data';
import { isBadgeUnlocked } from '@/lib/rules/badges';
import { getChallengeBirds, getCurrentChallenge } from '@/lib/rules/challenge';
import { formatMonthYear } from '@/lib/rules/dates';
import { computeStats } from '@/lib/rules/stats';

// Rassemble tout ce que l'écran Profil affiche. L'écran n'a plus qu'à dessiner.
function loadProfileData() {
  const profile = getProfile();
  const observations = getObservations();
  const birdsById = getBirdsById();
  const now = new Date();
  const challenge = getCurrentChallenge(getChallenges(), now);

  return {
    name: profile.nom_user,
    subtitle: profile.titre_user + ' depuis ' + formatMonthYear(profile.date_inscription_user),
    stats: computeStats(observations),
    challenge: challenge && {
      text: challenge.texte_defi,
      goal: challenge.objectif_defi,
      birds: getChallengeBirds(challenge, observations, birdsById, now),
    },
    badges: getBadges().map((badge) => ({
      id: badge.id_badge,
      name: badge.nom_badge,
      icon: badge.icone_badge,
      unlocked: isBadgeUnlocked(badge, observations, birdsById),
    })),
  };
}

export function useProfileData() {
  const [data, setData] = useState(loadProfileData);

  // On relit les données chaque fois que l'écran revient au premier plan
  // (par exemple après une identification, ou au retour des réglages).
  useFocusEffect(
    useCallback(() => {
      setData(loadProfileData());
    }, []),
  );

  return data;
}
