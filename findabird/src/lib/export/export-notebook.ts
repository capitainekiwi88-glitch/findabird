import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { getBirdsById } from '@/lib/data/catalog';
import { getObservations } from '@/lib/data/user-data';

import { CsvExportStrategy } from './csv-export-strategy';
import type { ExportRow, ExportStrategy } from './export-strategy';
import { JsonExportStrategy } from './json-export-strategy';

// Les formats proposés. Pour en ajouter un : écrire sa classe, puis l'ajouter à cette liste.
export const EXPORT_STRATEGIES: Record<string, ExportStrategy> = {
  csv: new CsvExportStrategy(),
  json: new JsonExportStrategy(),
};

// Écrit le carnet dans un fichier au format choisi, puis ouvre le menu de partage du téléphone.
export async function exportNotebook(strategy: ExportStrategy): Promise<void> {
  const birdsById = getBirdsById();
  const rows: ExportRow[] = getObservations().map((observation) => ({
    date: observation.date_observation,
    nom: birdsById.get(observation.id_oiseau)?.nom_oiseau ?? observation.id_oiseau,
    nom_scientifique: observation.id_oiseau,
    latitude: observation.latitude_observation,
    longitude: observation.longitude_observation,
  }));

  const file = new File(Paths.cache, 'carnet-findabird.' + strategy.extension);
  file.create({ overwrite: true });
  await file.write(strategy.build(rows));
  await Sharing.shareAsync(file.uri, {
    mimeType: strategy.mimeType,
    dialogTitle: 'Exporter mon carnet',
  });
}
