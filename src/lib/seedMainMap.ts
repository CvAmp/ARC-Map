import { mapService } from './mapService';
import { Database } from '../types/database';

type MapInsert = Database['public']['Tables']['maps']['Insert'];
type RegionInsert = Database['public']['Tables']['regions']['Insert'];
type TileInsert = Database['public']['Tables']['tiles']['Insert'];

export async function seedMainMap(userId?: string) {
  try {
    console.log('Starting ARC Main Map migration...');

    const mapData: MapInsert = {
      creator_id: userId || null,
      name: 'ARC Main Map',
      slug: 'arc-main-map',
      description: 'The complete ARC map with all zones',
      total_tiles: 0,
      svg_filename: 'ARC-Map_Main.svg',
      config: {
        startingStagingAreas: [],
        nonSelectableTiles: []
      },
      is_public: true
    };

    console.log('Creating main map record...');
    let map;
    try {
      map = await mapService.createMap(mapData);
    } catch (error: any) {
      if (error?.code === '23505') {
        console.log('Main map already exists, fetching existing map...');
        map = await mapService.getMapBySlug('arc-main-map');
      } else {
        throw error;
      }
    }

    if (!map) {
      throw new Error('Failed to create or fetch main map');
    }

    console.log(`Main map created with ID: ${map.id}`);

    await seedZone3(map.id);

    console.log('ARC Main Map migration completed successfully!');
    return map;
  } catch (error) {
    console.error('Error during ARC Main Map migration:', error);
    throw error;
  }
}

async function seedZone3(mapId: string) {
  console.log('Seeding Zone 3...');

  const regionData: RegionInsert = {
    map_id: mapId,
    name: 'Zone 3',
    slug: 'zone-3',
    svg_filename: 'ARC-Map_Main.svg',
    svg_group_id: 'zone_3'
  };

  console.log('Creating Zone 3 region...');
  const region = await mapService.createRegion(regionData);

  if (!region) {
    throw new Error('Failed to create Zone 3 region');
  }

  console.log(`Zone 3 region created with ID: ${region.id}`);

  const tiles: TileInsert[] = [];
  const totalTiles = 46;

  for (let i = 0; i < totalTiles; i++) {
    tiles.push({
      map_id: mapId,
      region_id: region.id,
      tile_index: i,
      name: `Zone 3 - Tile ${i + 1}`,
      is_selectable: true
    });
  }

  console.log(`Creating ${totalTiles} tiles for Zone 3...`);

  for (const tile of tiles) {
    await mapService.createTile(tile);
  }

  console.log(`Zone 3 completed with ${totalTiles} tiles`);
}

export async function checkIfMainMapExists(): Promise<boolean> {
  try {
    const map = await mapService.getMapBySlug('arc-main-map');
    return !!map;
  } catch (error) {
    console.error('Error checking if main map exists:', error);
    return false;
  }
}
