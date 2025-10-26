import { mapService } from './mapService';
import { Database } from '../types/database';

type MapInsert = Database['public']['Tables']['maps']['Insert'];
type RegionInsert = Database['public']['Tables']['regions']['Insert'];
type TileInsert = Database['public']['Tables']['tiles']['Insert'];

export async function seedVaultOfMurongMap(userId?: string) {
  try {
    console.log('Starting Vault of Murong migration...');

    const mapData: MapInsert = {
      creator_id: userId || null,
      name: 'Vault of Murong',
      slug: 'vault-of-murong',
      description: 'The original Vault of Murong map',
      total_tiles: 52,
      svg_filename: 'vault-of-murong/Vault_of_Murong.svg',
      config: {
        startingStagingAreas: ['tile-0', 'tile-17', 'tile-29', 'tile-51'],
        postsOfMurong: ['tile-39', 'tile-15', 'tile-28', 'tile-37'],
        vaultTile: 'tile-36',
        postsRequired: 2,
        nonSelectableTiles: ['tile-16', 'tile-35']
      },
      is_public: true
    };

    console.log('Creating map record...');
    const map = await mapService.createMap(mapData);

    if (!map) {
      throw new Error('Failed to create map');
    }

    console.log(`Map created with ID: ${map.id}`);

    const regionData: RegionInsert = {
      map_id: map.id,
      name: 'Full Map',
      slug: 'full-map',
      display_order: 0,
      svg_filename: 'vault-of-murong/Vault_of_Murong.svg',
      tile_count: 52
    };

    console.log('Creating region...');
    const region = await mapService.createRegion(regionData);

    if (!region) {
      throw new Error('Failed to create region');
    }

    console.log(`Region created with ID: ${region.id}`);

    const nonSelectableTiles = new Set([16, 35]);
    const stagingAreas = new Set([0, 17, 29, 51]);
    const postsOfMurong = new Set([39, 15, 28, 37]);
    const vaultTile = 36;

    const tiles: TileInsert[] = [];
    for (let i = 0; i < 52; i++) {
      let tileType = 'normal';
      if (stagingAreas.has(i)) {
        tileType = 'staging';
      } else if (postsOfMurong.has(i)) {
        tileType = 'post';
      } else if (vaultTile === i) {
        tileType = 'vault';
      }

      tiles.push({
        map_id: map.id,
        region_id: region.id,
        tile_index: i,
        is_selectable: !nonSelectableTiles.has(i),
        tile_type: tileType
      });
    }

    console.log('Creating tiles...');
    await mapService.createTiles(tiles);
    console.log('Tiles created successfully');

    console.log('Vault of Murong migration completed!');
    return { map, region };

  } catch (error) {
    console.error('Error seeding Vault of Murong map:', error);
    throw error;
  }
}

export async function checkIfVaultMapExists(): Promise<boolean> {
  try {
    const map = await mapService.getMapBySlug('vault-of-murong');
    return !!map;
  } catch (error) {
    return false;
  }
}
