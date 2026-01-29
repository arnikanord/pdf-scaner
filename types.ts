export enum AppScreen {
  HOME = 'HOME',
  CAMERA = 'CAMERA',
  EDITOR = 'EDITOR',
  SHARE = 'SHARE'
}

export interface DocumentMetadata {
  title: string;
  summary: string;
}

export interface Point {
  x: number;
  y: number;
}
