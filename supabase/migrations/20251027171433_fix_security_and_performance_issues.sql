/*
  # Fix Security and Performance Issues

  1. Missing Indexes
    - Add indexes for foreign keys on `map_shares` table
    - Add index for foreign key on `tile_colors` table
    
  2. RLS Policy Optimization
    - Replace `auth.uid()` with `(select auth.uid())` in all policies
    - This prevents re-evaluation for each row, improving performance at scale
    
  3. Function Security
    - Set immutable search_path for `update_updated_at_column` function
    
  Notes:
    - Unused indexes are kept as they may be used in the future as data grows
    - Multiple permissive policies are acceptable for different access patterns
*/

-- =====================================================
-- 1. ADD MISSING INDEXES FOR FOREIGN KEYS
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_map_shares_created_by 
ON public.map_shares(created_by);

CREATE INDEX IF NOT EXISTS idx_map_shares_shared_with_user_id 
ON public.map_shares(shared_with_user_id);

CREATE INDEX IF NOT EXISTS idx_tile_colors_user_id 
ON public.tile_colors(user_id);

-- =====================================================
-- 2. OPTIMIZE RLS POLICIES - MAPS TABLE
-- =====================================================

DROP POLICY IF EXISTS "Creators can delete own maps" ON public.maps;
CREATE POLICY "Creators can delete own maps"
  ON public.maps FOR DELETE TO authenticated
  USING (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "Creators can insert own maps" ON public.maps;
CREATE POLICY "Creators can insert own maps"
  ON public.maps FOR INSERT TO authenticated
  WITH CHECK (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "Creators can update own maps" ON public.maps;
CREATE POLICY "Creators can update own maps"
  ON public.maps FOR UPDATE TO authenticated
  USING (creator_id = (select auth.uid()))
  WITH CHECK (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "Creators can view own maps" ON public.maps;
CREATE POLICY "Creators can view own maps"
  ON public.maps FOR SELECT TO authenticated
  USING (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users with shares can view maps" ON public.maps;
CREATE POLICY "Users with shares can view maps"
  ON public.maps FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.map_shares
      WHERE map_shares.map_id = maps.id
      AND map_shares.shared_with_user_id = (select auth.uid())
    )
  );

-- =====================================================
-- 3. OPTIMIZE RLS POLICIES - REGIONS TABLE
-- =====================================================

DROP POLICY IF EXISTS "Map creators can manage regions" ON public.regions;
CREATE POLICY "Map creators can manage regions"
  ON public.regions FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = regions.map_id
      AND maps.creator_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users with map access can view regions" ON public.regions;
CREATE POLICY "Users with map access can view regions"
  ON public.regions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = regions.map_id
      AND (
        maps.is_public = true
        OR maps.creator_id = (select auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = (select auth.uid())
        )
      )
    )
  );

-- =====================================================
-- 4. OPTIMIZE RLS POLICIES - TILES TABLE
-- =====================================================

DROP POLICY IF EXISTS "Map creators can manage tiles" ON public.tiles;
CREATE POLICY "Map creators can manage tiles"
  ON public.tiles FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = tiles.map_id
      AND maps.creator_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users with map access can view tiles" ON public.tiles;
CREATE POLICY "Users with map access can view tiles"
  ON public.tiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = tiles.map_id
      AND (
        maps.is_public = true
        OR maps.creator_id = (select auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = (select auth.uid())
        )
      )
    )
  );

-- =====================================================
-- 5. OPTIMIZE RLS POLICIES - TILE_COLORS TABLE
-- =====================================================

DROP POLICY IF EXISTS "Users with edit permission can delete colors" ON public.tile_colors;
CREATE POLICY "Users with edit permission can delete colors"
  ON public.tile_colors FOR DELETE TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = tile_colors.map_id
      AND maps.creator_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users with edit permission can set colors" ON public.tile_colors;
CREATE POLICY "Users with edit permission can set colors"
  ON public.tile_colors FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.creator_id = (select auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = (select auth.uid())
          AND map_shares.permission_level = 'edit'
        )
      )
    )
  );

DROP POLICY IF EXISTS "Users with edit permission can update colors" ON public.tile_colors;
CREATE POLICY "Users with edit permission can update colors"
  ON public.tile_colors FOR UPDATE TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = tile_colors.map_id
      AND maps.creator_id = (select auth.uid())
    )
  )
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users with map access can view colors" ON public.tile_colors;
CREATE POLICY "Users with map access can view colors"
  ON public.tile_colors FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = tile_colors.map_id
      AND (
        maps.is_public = true
        OR maps.creator_id = (select auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.map_shares
          WHERE map_shares.map_id = maps.id
          AND map_shares.shared_with_user_id = (select auth.uid())
        )
      )
    )
  );

-- =====================================================
-- 6. OPTIMIZE RLS POLICIES - MAP_SHARES TABLE
-- =====================================================

DROP POLICY IF EXISTS "Map creators can create shares" ON public.map_shares;
CREATE POLICY "Map creators can create shares"
  ON public.map_shares FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = map_shares.map_id
      AND maps.creator_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Map creators can delete shares" ON public.map_shares;
CREATE POLICY "Map creators can delete shares"
  ON public.map_shares FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = map_shares.map_id
      AND maps.creator_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Map creators can view shares" ON public.map_shares;
CREATE POLICY "Map creators can view shares"
  ON public.map_shares FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.maps
      WHERE maps.id = map_shares.map_id
      AND maps.creator_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Shared users can view their shares" ON public.map_shares;
CREATE POLICY "Shared users can view their shares"
  ON public.map_shares FOR SELECT TO authenticated
  USING (shared_with_user_id = (select auth.uid()));

-- =====================================================
-- 7. OPTIMIZE RLS POLICIES - USER_SESSIONS TABLE
-- =====================================================

DROP POLICY IF EXISTS "Users can create own sessions" ON public.user_sessions;
CREATE POLICY "Users can create own sessions"
  ON public.user_sessions FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can delete own sessions" ON public.user_sessions;
CREATE POLICY "Users can delete own sessions"
  ON public.user_sessions FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can update own sessions" ON public.user_sessions;
CREATE POLICY "Users can update own sessions"
  ON public.user_sessions FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users can view own sessions" ON public.user_sessions;
CREATE POLICY "Users can view own sessions"
  ON public.user_sessions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

-- =====================================================
-- 8. FIX FUNCTION SECURITY
-- =====================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
