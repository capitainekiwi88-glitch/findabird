# Tests

Les tests vérifient les règles du profil, les données de l'utilisateur, la synchronisation et le Carnet.
Ils tournent sur l'ordinateur, sans téléphone ni réseau.

## Lancer

```bash
npm install -D jest-expo jest @types/jest @testing-library/react-native react-test-renderer@19.3.0
npm test                 # tous les tests
npm run test:coverage    # avec le taux de couverture
```

Ajouter dans `package.json`, section `"scripts"` :

```json
"test": "jest",
"test:coverage": "jest --coverage"
```

## Ce qui est testé

| Dossier | Fichier testé | Ce qu'on vérifie |
|---|---|---|
| `__tests__/rules/` | `lib/rules/*` | dates, familles d'oiseaux, statistiques, badges, défi de la semaine |
| `__tests__/data/` | `lib/data/user-data.ts` | profil, réglages, observations, suppression |
| `__tests__/sync/` | `lib/sync/sync-service.ts`, `offline-sync-strategy.ts` | choix de la stratégie, file d'envoi, catalogue, erreurs |
| `__tests__/hooks/` | `hooks/use-carnet-data.ts` | tri, recherche, comptes, dates du Carnet |

`test-utils/factories.ts` fabrique des observations, oiseaux, badges et défis de test.

## Ce qui n'est pas testé

L'écran lui-même (boutons, caméra), le modèle ONNX, Supabase et la carte : ils demandent un téléphone ou un vrai réseau.
Ils se vérifient à la main, avec la démo.
