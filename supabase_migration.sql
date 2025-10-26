/*
  # Game Maps Schema - Complete Database Structure

  ## Overview
  This migration creates a complete database schema for managing large game maps with custom regions,
  tile-based coloring, and multi-user sharing capabilities.

  ## Instructions
  Run this SQL in your Supabase SQL Editor or via the Supabase CLI

  ## New Tables

  ### 1. `maps` - Main table for storing game map metadata
  ### 2. `regions` - Custom topographical regions within a map
  ### 3. `tiles` - Individual tile data for each map
  ### 4. `tile_colors` - Tracks color assignments for tiles
  ### 5. `map_shares` - Manages sharing and permissions
  ### 6. `user_sessions` - Tracks active user sessions and loaded regions
*/

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Maps table
CREATE TABLE IF NOT EXISTS maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  total_tiles integer NOT NULL DEFAULT 0,
  svg_filename text NOT NULL,
  config jsonb DEFAULT '{}'::jsonb,
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Regions table
CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  boundary_data jsonb,
  svg_filename text NOT NULL,
  tile_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(map_id, slug)
);

-- Tiles table
CREATE TABLE IF NOT EXISTS tiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  region_id uuid NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
  tile_index integer NOT NULL,
  path_data jsonb,
  is_selectable boolean DEFAULT true,
  tile_type text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(map_id, tile_index)
);

-- Tile colors table
CREATE TABLE IF NOT EXISTS tile_colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tile_id uuid NOT NULL REFERENCES tiles(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  color text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(tile_id, user_id)
);

-- Map shares table
CREATE TABLE IF NOT EXISTS map_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  map_id uuid NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  shared_with_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  share_token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'base64'),
  permission_level text NOT NULL CHECK (permission_level IN ('view', 'edit')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz
);

-- User sessions table
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  map_id uuid NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
  loaded_regions jsonb DEFAULT '[]'::jsonb,
  last_activity timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_maps_creator ON maps(creator_id);
CREATE INDEX IF NOT EXISTS idx_maps_slug ON maps(slug);
CREATE INDEX IF NOT EXISTS idx_regions_map ON regions(map_id);
CREATE INDEX IF NOT EXISTS idx_regions_display_order ON regions(map_id, display_order);
CREATE INDEX IF NOT EXISTS idx_tiles_map ON tiles(map_id);
CREATE INDEX IF NOT EXISTS idx_tiles_region ON tiles(region_id);
CREATE INDEX IF NOT EXISTS idx_tiles_index ON tiles(map_id, tile_index);
CREATE INDEX IF NOT EXISTS idx_tile_colors_tile ON tile_colors(tile_id);
CREATE INDEX IF NOT EXISTS idx_tile_colors_map ON tile_colors(map_id);
CREATE INDEX IF NOT EXISTS idx_map_shares_token ON map_shares(share_token);
CREATE INDEX IF NOT EXISTS idx_map_shares_map ON map_shares(map_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_map ON user_sessions(map_id);

-- Enable Row Level Security
ALTER TABLE maps ENABLE ROW LEVEL SECURITY;
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tile_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE map_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for maps table
CREATE POLICY "Creators can view own maps"
  ON maps FOR SELECT
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Creators can insert own maps"
  ON maps FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can update own maps"
  ON maps FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Creators can delete own maps"
  ON maps FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE POLICY "Users with shares can view maps"
  ON maps FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM map_shares
      WHERE map_shares.map_id = maps.id
      AND (
        map_shares.shared_with_user_id = auth.uid()
        OR map_shares.permission_level = 'view'
      )
      AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
    )
  );

CREATE POLICY "Public maps are viewable by all"
  ON maps FOR SELECT
  USING (is_public = true);

-- RLS Policies for regions table
CREATE POLICY "Users with map access can view regions"
  ON regions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = regions.map_id
      AND (
        maps.creator_id = auth.uid()
        OR maps.is_public = true
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND (
            map_shares.shared_with_user_id = auth.uid()
            OR map_shares.permission_level = 'view'
          )
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  );

CREATE POLICY "Map creators can manage regions"
  ON regions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = regions.map_id
      AND maps.creator_id = auth.uid()
    )
  );

-- RLS Policies for tiles table
CREATE POLICY "Users with map access can view tiles"
  ON tiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tiles.map_id
      AND (
        maps.creator_id = auth.uid()
        OR maps.is_public = true
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND (
            map_shares.shared_with_user_id = auth.uid()
            OR map_shares.permission_level = 'view'
          )
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  );

CREATE POLICY "Map creators can manage tiles"
  ON tiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tiles.map_id
      AND maps.creator_id = auth.uid()
    )
  );

-- RLS Policies for tile_colors table
CREATE POLICY "Users with map access can view colors"
  ON tile_colors FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.creator_id = auth.uid()
        OR maps.is_public = true
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND (
            map_shares.shared_with_user_id = auth.uid()
            OR map_shares.permission_level = 'view'
          )
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  );

CREATE POLICY "Users with edit permission can set colors"
  ON tile_colors FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.creator_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = auth.uid()
          AND map_shares.permission_level = 'edit'
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  );

CREATE POLICY "Users with edit permission can update colors"
  ON tile_colors FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.creator_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = auth.uid()
          AND map_shares.permission_level = 'edit'
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.creator_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = auth.uid()
          AND map_shares.permission_level = 'edit'
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  );

CREATE POLICY "Users with edit permission can delete colors"
  ON tile_colors FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.creator_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = auth.uid()
          AND map_shares.permission_level = 'edit'
          AND (map_shares.expires_at IS NULL OR map_shares.expires_at > now())
        )
      )
    )
  );

-- RLS Policies for map_shares table
CREATE POLICY "Map creators can view shares"
  ON map_shares FOR SELECT
  TO authenticated
  USING (created_by = auth.uid());

CREATE POLICY "Map creators can create shares"
  ON map_shares FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = map_shares.map_id
      AND maps.creator_id = auth.uid()
    )
  );

CREATE POLICY "Map creators can delete shares"
  ON map_shares FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = map_shares.map_id
      AND maps.creator_id = auth.uid()
    )
  );

CREATE POLICY "Shared users can view their shares"
  ON map_shares FOR SELECT
  TO authenticated
  USING (shared_with_user_id = auth.uid());

-- RLS Policies for user_sessions table
CREATE POLICY "Users can view own sessions"
  ON user_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create own sessions"
  ON user_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own sessions"
  ON user_sessions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own sessions"
  ON user_sessions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_maps_updated_at
  BEFORE UPDATE ON maps
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tile_colors_updated_at
  BEFORE UPDATE ON tile_colors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
