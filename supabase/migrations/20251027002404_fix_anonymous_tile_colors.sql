/*
  # Fix Anonymous User Tile Colors

  ## Summary
  This migration fixes the tile_colors table to properly handle anonymous users.
  Since NULL values in unique constraints don't work as expected (NULL != NULL in SQL),
  we need a different approach for anonymous users.

  ## Changes
  1. Drop the existing unique constraint on (tile_id, user_id)
  2. Add a unique constraint on tile_id where user_id is NULL
  3. Keep a unique constraint on (tile_id, user_id) where user_id is NOT NULL

  ## Notes
  - This allows only one color per tile for anonymous users
  - Authenticated users can still have their own colors per tile
*/

-- Drop the existing constraint
ALTER TABLE tile_colors 
DROP CONSTRAINT IF EXISTS tile_colors_tile_id_user_id_key;

-- Add a unique constraint for anonymous users (where user_id IS NULL)
CREATE UNIQUE INDEX tile_colors_tile_id_anonymous_key 
ON tile_colors (tile_id) 
WHERE user_id IS NULL;

-- Add a unique constraint for authenticated users
CREATE UNIQUE INDEX tile_colors_tile_id_user_id_key 
ON tile_colors (tile_id, user_id) 
WHERE user_id IS NOT NULL;
