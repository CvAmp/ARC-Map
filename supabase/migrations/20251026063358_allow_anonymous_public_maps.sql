/*
  # Allow Anonymous Access to Public Maps

  ## Summary
  This migration adds RLS policies to allow anonymous (non-authenticated) users to:
  - Insert new public maps
  - Create regions and tiles for public maps
  - View public maps, regions, and tiles
  - Set tile colors for public maps

  ## Changes
  1. **Maps Table**: Allow anonymous users to insert and view public maps
  2. **Regions Table**: Allow anonymous users to create regions for public maps
  3. **Tiles Table**: Allow anonymous users to create and view tiles for public maps
  4. **Tile Colors Table**: Allow anonymous users to set colors for tiles on public maps

  ## Security Notes
  - Only applies to maps where `is_public = true`
  - Does not grant access to private maps
  - Anonymous users cannot modify existing maps (only create new ones)
*/

-- Allow anonymous users to insert public maps
CREATE POLICY "Anonymous users can create public maps"
  ON maps FOR INSERT
  TO anon
  WITH CHECK (is_public = true AND creator_id IS NULL);

-- Allow anonymous users to view public maps (already covered but making explicit)
CREATE POLICY "Anonymous users can view public maps"
  ON maps FOR SELECT
  TO anon
  USING (is_public = true);

-- Allow anonymous users to create regions for public maps
CREATE POLICY "Anonymous users can create regions for public maps"
  ON regions FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = regions.map_id
      AND maps.is_public = true
    )
  );

CREATE POLICY "Anonymous users can view regions for public maps"
  ON regions FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = regions.map_id
      AND maps.is_public = true
    )
  );

-- Allow anonymous users to create tiles for public maps
CREATE POLICY "Anonymous users can create tiles for public maps"
  ON tiles FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tiles.map_id
      AND maps.is_public = true
    )
  );

CREATE POLICY "Anonymous users can view tiles for public maps"
  ON tiles FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tiles.map_id
      AND maps.is_public = true
    )
  );

-- Allow anonymous users to set colors for public maps
CREATE POLICY "Anonymous users can view colors for public maps"
  ON tile_colors FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND maps.is_public = true
    )
  );

CREATE POLICY "Anonymous users can set colors for public maps"
  ON tile_colors FOR INSERT
  TO anon
  WITH CHECK (
    user_id IS NULL
    AND EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND maps.is_public = true
    )
  );

CREATE POLICY "Anonymous users can update colors for public maps"
  ON tile_colors FOR UPDATE
  TO anon
  USING (
    user_id IS NULL
    AND EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND maps.is_public = true
    )
  )
  WITH CHECK (
    user_id IS NULL
    AND EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND maps.is_public = true
    )
  );

CREATE POLICY "Anonymous users can delete colors for public maps"
  ON tile_colors FOR DELETE
  TO anon
  USING (
    user_id IS NULL
    AND EXISTS (
      SELECT 1 FROM maps
      WHERE maps.id = tile_colors.map_id
      AND maps.is_public = true
    )
  );
