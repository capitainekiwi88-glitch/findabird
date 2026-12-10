import type { ExportRow, ExportStrategy } from './export-strategy';

// Export pour les développeurs ou pour un autre logiciel.
export class JsonExportStrategy implements ExportStrategy {
  readonly label = 'JSON';
  readonly extension = 'json';
  readonly mimeType = 'application/json';

  build(rows: ExportRow[]): string {
    return JSON.stringify(rows, null, 2);
  }
}
