export interface Database {
  public: {
    Tables: {
      maps: {
        Row: {
          id: string;
          creator_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          total_tiles: number;
          svg_filename: string;
          config: MapConfig;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          creator_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          total_tiles?: number;
          svg_filename: string;
          config?: MapConfig;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          creator_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
          total_tiles?: number;
          svg_filename?: string;
          config?: MapConfig;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      regions: {
        Row: {
          id: string;
          map_id: string;
          name: string;
          slug: string;
          display_order: number;
          boundary_data: BoundaryData | null;
          svg_filename: string;
          tile_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          map_id: string;
          name: string;
          slug: string;
          display_order?: number;
          boundary_data?: BoundaryData | null;
          svg_filename: string;
          tile_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          map_id?: string;
          name?: string;
          slug?: string;
          display_order?: number;
          boundary_data?: BoundaryData | null;
          svg_filename?: string;
          tile_count?: number;
          created_at?: string;
        };
      };
      tiles: {
        Row: {
          id: string;
          map_id: string;
          region_id: string;
          tile_index: number;
          path_data: PathData | null;
          is_selectable: boolean;
          tile_type: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          map_id: string;
          region_id: string;
          tile_index: number;
          path_data?: PathData | null;
          is_selectable?: boolean;
          tile_type?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          map_id?: string;
          region_id?: string;
          tile_index?: number;
          path_data?: PathData | null;
          is_selectable?: boolean;
          tile_type?: string | null;
          created_at?: string;
        };
      };
      tile_colors: {
        Row: {
          id: string;
          tile_id: string;
          map_id: string;
          user_id: string | null;
          color: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tile_id: string;
          map_id: string;
          user_id?: string | null;
          color: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          tile_id?: string;
          map_id?: string;
          user_id?: string | null;
          color?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      map_shares: {
        Row: {
          id: string;
          map_id: string;
          shared_with_user_id: string | null;
          share_token: string;
          permission_level: 'view' | 'edit';
          created_by: string;
          created_at: string;
          expires_at: string | null;
        };
        Insert: {
          id?: string;
          map_id: string;
          shared_with_user_id?: string | null;
          share_token?: string;
          permission_level: 'view' | 'edit';
          created_by: string;
          created_at?: string;
          expires_at?: string | null;
        };
        Update: {
          id?: string;
          map_id?: string;
          shared_with_user_id?: string | null;
          share_token?: string;
          permission_level?: 'view' | 'edit';
          created_by?: string;
          created_at?: string;
          expires_at?: string | null;
        };
      };
      user_sessions: {
        Row: {
          id: string;
          user_id: string | null;
          map_id: string;
          loaded_regions: string[];
          last_activity: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          map_id: string;
          loaded_regions?: string[];
          last_activity?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          map_id?: string;
          loaded_regions?: string[];
          last_activity?: string;
        };
      };
    };
  };
}

export interface MapConfig {
  startingStagingAreas?: string[];
  postsOfMurong?: string[];
  vaultTile?: string;
  postsRequired?: number;
  nonSelectableTiles?: string[];
  [key: string]: unknown;
}

export interface BoundaryData {
  type: 'polygon' | 'rectangle';
  coordinates: number[][];
  [key: string]: unknown;
}

export interface PathData {
  d: string;
  [key: string]: unknown;
}

export type MapWithRegions = Database['public']['Tables']['maps']['Row'] & {
  regions: Database['public']['Tables']['regions']['Row'][];
};

export type RegionWithTiles = Database['public']['Tables']['regions']['Row'] & {
  tiles: Database['public']['Tables']['tiles']['Row'][];
};

export type TileWithColor = Database['public']['Tables']['tiles']['Row'] & {
  color?: string;
};
