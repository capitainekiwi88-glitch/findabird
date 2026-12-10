import type { ExportRow, ExportStrategy } from './export-strategy';

// Entoure une valeur de guillemets.
// Un guillemet présent dans le texte est doublé : c'est la règle du format CSV.
function quote(value: string | number | null): string {
  return '"' + String(value ?? '').replace(/"/g, '""') + '"';
}

// Export pour tableur.
// Le point-virgule est le séparateur attendu par Excel et LibreOffice en français.
export class CsvExportStrategy implements ExportStrategy {
  readonly label = 'CSV';
  readonly extension = 'csv';
  readonly mimeType = 'text/csv';

  build(rows: ExportRow[]): string {
    const lines = ['date;nom;nom_scientifique;latitude;longitude'];
    for (const row of rows) {
      const values = [row.date, row.nom, row.nom_scientifique, row.latitude, row.longitude];
      lines.push(values.map(quote).join(';'));
    }
    // \uFEFF est un caractère invisible qui signale à Excel que le texte est en UTF-8.
    return '\uFEFF' + lines.join('\n');
  }
}
