import { supabase } from './supabase';
import { Database } from '../types/database';

type MapRow = Database['public']['Tables']['maps']['Row'];
type MapInsert = Database['public']['Tables']['maps']['Insert'];
type RegionRow = Database['public']['Tables']['regions']['Row'];
type RegionInsert = Database['public']['Tables']['regions']['Insert'];
type TileInsert = Database['public']['Tables']['tiles']['Insert'];
type TileColorInsert = Database['public']['Tables']['tile_colors']['Insert'];

export const mapService = {
  supabase,

  async createMap(mapData: MapInsert) {
    const { data, error } = await supabase
      .from('maps')
      .insert(mapData)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getMap(mapId: string) {
    const { data, error } = await supabase
      .from('maps')
      .select('*')
      .eq('id', mapId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getMapBySlug(slug: string) {
    const { data, error } = await supabase
      .from('maps')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getUserMaps(userId: string) {
    const { data, error } = await supabase
      .from('maps')
      .select('*')
      .eq('creator_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async updateMap(mapId: string, updates: Partial<MapRow>) {
    const { data, error } = await supabase
      .from('maps')
      .update(updates)
      .eq('id', mapId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async deleteMap(mapId: string) {
    const { error } = await supabase
      .from('maps')
      .delete()
      .eq('id', mapId);

    if (error) throw error;
  },

  async createRegion(regionData: RegionInsert) {
    const { data, error } = await supabase
      .from('regions')
      .insert(regionData)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getMapRegions(mapId: string) {
    const { data, error } = await supabase
      .from('regions')
      .select('*')
      .eq('map_id', mapId)
      .order('display_order', { ascending: true });

    if (error) throw error;
    return data;
  },

  async getRegion(regionId: string) {
    const { data, error } = await supabase
      .from('regions')
      .select('*')
      .eq('id', regionId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async createTiles(tiles: TileInsert[]) {
    const { data, error } = await supabase
      .from('tiles')
      .insert(tiles)
      .select();

    if (error) throw error;
    return data;
  },

  async getRegionTiles(regionId: string) {
    const { data, error } = await supabase
      .from('tiles')
      .select('*')
      .eq('region_id', regionId)
      .order('tile_index', { ascending: true });

    if (error) throw error;
    return data;
  },

  async getMapTiles(mapId: string) {
    const { data, error } = await supabase
      .from('tiles')
      .select('*')
      .eq('map_id', mapId)
      .order('tile_index', { ascending: true });

    if (error) throw error;
    return data;
  },

  async setTileColor(colorData: TileColorInsert) {
    if (colorData.user_id === null) {
      const { data: existing } = await supabase
        .from('tile_colors')
        .select('id')
        .eq('tile_id', colorData.tile_id)
        .is('user_id', null)
        .maybeSingle();

      if (existing) {
        const { data, error } = await supabase
          .from('tile_colors')
          .update({ color: colorData.color, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
          .select()
          .maybeSingle();

        if (error) throw error;
        return data;
      }
    }

    const { data, error } = await supabase
      .from('tile_colors')
      .insert(colorData)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getTileColors(mapId: string, userId?: string) {
    let query = supabase
      .from('tile_colors')
      .select('*')
      .eq('map_id', mapId);

    if (userId) {
      query = query.eq('user_id', userId);
    } else {
      query = query.is('user_id', null);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data;
  },

  async deleteTileColor(tileId: string, userId: string | null) {
    let query = supabase
      .from('tile_colors')
      .delete()
      .eq('tile_id', tileId);

    if (userId) {
      query = query.eq('user_id', userId);
    } else {
      query = query.is('user_id', null);
    }

    const { error } = await query;

    if (error) throw error;
  },

  async createShare(mapId: string, permissionLevel: 'view' | 'edit', createdBy: string, sharedWithUserId?: string) {
    const { data, error } = await supabase
      .from('map_shares')
      .insert({
        map_id: mapId,
        permission_level: permissionLevel,
        created_by: createdBy,
        shared_with_user_id: sharedWithUserId || null
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getMapShares(mapId: string) {
    const { data, error } = await supabase
      .from('map_shares')
      .select('*')
      .eq('map_id', mapId);

    if (error) throw error;
    return data;
  },

  async getShareByToken(token: string) {
    const { data, error } = await supabase
      .from('map_shares')
      .select('*, maps(*)')
      .eq('share_token', token)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async deleteShare(shareId: string) {
    const { error } = await supabase
      .from('map_shares')
      .delete()
      .eq('id', shareId);

    if (error) throw error;
  },

  subscribeToTileColors(mapId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`tile_colors:${mapId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tile_colors',
          filter: `map_id=eq.${mapId}`
        },
        callback
      )
      .subscribe();
  }
};
