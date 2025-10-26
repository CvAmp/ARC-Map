export interface MapConfig {
  id: string;
  name: string;
  svgFilename: string;
  tileCount: number;
  startingStagingAreas: Set<string>;
  postsOfMurong: Set<string>;
  vaultTile: string;
  postsRequired: number;
  nonSelectableTiles?: Set<string>;
}

export const MAPS: Record<string, MapConfig> = {
  'vault-of-murong': {
    id: 'vault-of-murong',
    name: 'Vault of Murong',
    svgFilename: 'Vault_of_Murong.svg',
    tileCount: 52,
    startingStagingAreas: new Set(['tile-0', 'tile-17', 'tile-29', 'tile-51']),
    postsOfMurong: new Set(['tile-39', 'tile-15', 'tile-28', 'tile-37']),
    vaultTile: 'tile-36',
    postsRequired: 2,
    nonSelectableTiles: new Set(['tile-16', 'tile-35']),
  },
  'second-map': {
    id: 'second-map',
    name: 'Game Map',
    svgFilename: 'Game_Map.svg',
    tileCount: 52,
    startingStagingAreas: new Set(['tile-0', 'tile-17', 'tile-29', 'tile-51']),
    postsOfMurong: new Set(['tile-10', 'tile-20', 'tile-30', 'tile-40']),
    vaultTile: 'tile-25',
    postsRequired: 2,
  },
};

export const MAP_IDS = Object.keys(MAPS);
