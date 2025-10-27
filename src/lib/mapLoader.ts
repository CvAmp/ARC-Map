import { mapService } from './mapService';
import { Database } from '../types/database';
import { seedVaultOfMurongMap, checkIfVaultMapExists } from './seedVaultMap';
import { seedMainMap, checkIfMainMapExists } from './seedMainMap';

type MapRow = Database['public']['Tables']['maps']['Row'];
type RegionRow = Database['public']['Tables']['regions']['Row'];
type TileRow = Database['public']['Tables']['tiles']['Row'];

export interface LoadedMap {
  map: MapRow;
  regions: RegionRow[];
  tiles: TileRow[];
}

export interface MapListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  total_tiles: number;
  selectable_tiles: number;
  config: any;
  is_public: boolean;
}

export const mapLoader = {
  async initializeVaultMap(): Promise<void> {
    const exists = await checkIfVaultMapExists();
    if (!exists) {
      console.log('Vault of Murong not found in database, creating...');
      await seedVaultOfMurongMap();
    } else {
      console.log('Vault of Murong already exists in database');
    }
  },

  async initializeMainMap(): Promise<void> {
    const exists = await checkIfMainMapExists();
    if (!exists) {
      console.log('ARC Main Map not found in database, creating...');
      await seedMainMap();
    } else {
      console.log('ARC Main Map already exists in database');
    }
  },

  async getAvailableMaps(): Promise<MapListItem[]> {
    try {
      await this.initializeVaultMap();
      await this.initializeMainMap();

      const { data, error } = await mapService.supabase
        .from('maps')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Database error:', error);
        throw new Error(
          'Failed to connect to database. Please ensure the database migration has been run. See SETUP_INSTRUCTIONS.md for details.'
        );
      }

      return (data || []).map(map => {
        const nonSelectableTiles = Array.isArray(map.config?.nonSelectableTiles)
          ? map.config.nonSelectableTiles.length
          : 0;

        return {
          id: map.id,
          name: map.name,
          slug: map.slug,
          description: map.description,
          total_tiles: map.total_tiles,
          selectable_tiles: map.total_tiles - nonSelectableTiles,
          config: map.config,
          is_public: map.is_public
        };
      });
    } catch (error) {
      console.error('Error loading maps:', error);
      throw error;
    }
  },

  async loadMap(mapId: string): Promise<LoadedMap | null> {
    try {
      const map = await mapService.getMap(mapId);
      if (!map) return null;

      const regions = await mapService.getMapRegions(mapId);
      const tiles = await mapService.getMapTiles(mapId);

      return {
        map,
        regions: regions || [],
        tiles: tiles || []
      };
    } catch (error) {
      console.error('Error loading map:', error);
      return null;
    }
  },

  async loadMapBySlug(slug: string): Promise<LoadedMap | null> {
    try {
      const map = await mapService.getMapBySlug(slug);
      if (!map) return null;

      const regions = await mapService.getMapRegions(map.id);
      const tiles = await mapService.getMapTiles(map.id);

      return {
        map,
        regions: regions || [],
        tiles: tiles || []
      };
    } catch (error) {
      console.error('Error loading map by slug:', error);
      return null;
    }
  },

  async getTileColors(mapId: string, userId?: string): Promise<Record<string, string>> {
    try {
      const colors = await mapService.getTileColors(mapId, userId);
      const colorMap: Record<string, string> = {};

      if (colors) {
        for (const colorEntry of colors) {
          const tile = await mapService.supabase
            .from('tiles')
            .select('tile_index')
            .eq('id', colorEntry.tile_id)
            .maybeSingle();

          if (tile.data) {
            colorMap[`tile-${tile.data.tile_index}`] = colorEntry.color;
          }
        }
      }

      return colorMap;
    } catch (error) {
      console.error('Error loading tile colors:', error);
      return {};
    }
  },

  async setTileColor(mapId: string, tileId: string, color: string | null, userId?: string): Promise<void> {
    try {
      const tileIndex = parseInt(tileId.replace('tile-', ''));

      const { data: tile } = await mapService.supabase
        .from('tiles')
        .select('id')
        .eq('map_id', mapId)
        .eq('tile_index', tileIndex)
        .maybeSingle();

      if (!tile) {
        console.error('Tile not found:', tileId);
        return;
      }

      if (color === null) {
        await mapService.deleteTileColor(tile.id, userId || null);
      } else {
        await mapService.setTileColor({
          tile_id: tile.id,
          map_id: mapId,
          user_id: userId || null,
          color
        });
      }
    } catch (error) {
      console.error('Error setting tile color:', error);
      throw error;
    }
  },

  getTileById(tiles: TileRow[], tileId: string): TileRow | undefined {
    const tileIndex = parseInt(tileId.replace('tile-', ''));
    return tiles.find(t => t.tile_index === tileIndex);
  }
};
