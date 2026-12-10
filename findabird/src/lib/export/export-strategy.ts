// Une ligne du carnet, prête à être exportée.
export type ExportRow = {
  date: string;
  nom: string;
  nom_scientifique: string;
  latitude: number | null;
  longitude: number | null;
};

// Le contrat que doit respecter tout format d'export (pattern Strategy, encore).
export interface ExportStrategy {
  readonly label: string; // affiché dans les réglages, ex. « CSV »
  readonly extension: string; // fin du nom de fichier, ex. « csv »
  readonly mimeType: string; // type de fichier annoncé au téléphone
  build(rows: ExportRow[]): string; // fabrique le contenu du fichier
}
