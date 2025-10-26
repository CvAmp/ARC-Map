# Database Setup Instructions

## Overview
The application requires a Supabase database to be set up before it can run. Follow these steps to initialize your database.

## Step 1: Set Up Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Create a new project or use an existing one
3. Note your project URL and anon key

## Step 2: Update Environment Variables

Update `.env` with your Supabase credentials:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Step 3: Run Database Migration

### Option A: Using Supabase Dashboard (Recommended)

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy the entire contents of `supabase_migration.sql`
5. Paste into the SQL editor
6. Click **Run** to execute the migration

### Option B: Using Supabase CLI

If you have the Supabase CLI installed:

```bash
supabase db push --file supabase_migration.sql
```

## Step 4: Verify Database Setup

After running the migration, verify the following tables exist:
- `maps`
- `regions`
- `tiles`
- `tile_colors`
- `map_shares`
- `user_sessions`

## Step 5: Initial Data

The Vault of Murong map will be automatically seeded when you first load the application. The app will:
1. Check if the map exists
2. If not, create it automatically with all tiles and configuration
3. Make it publicly accessible

## Troubleshooting

### Tables Not Created
- Ensure you ran the entire SQL migration file
- Check for any SQL errors in the Supabase dashboard
- Verify you have appropriate permissions

### RLS Policies Issue
- The migration enables Row Level Security (RLS) on all tables
- Public maps can be viewed without authentication
- Tile colors can be set for public maps without authentication (stored with null user_id)

### Connection Issues
- Verify your Supabase URL and anon key are correct
- Check that your Supabase project is active
- Ensure your network can reach Supabase

## What Happens on First Run

When you start the application:
1. MapSelector will try to load available maps
2. It will initialize the Vault of Murong map if it doesn't exist
3. The map will be created with:
   - 52 tiles total
   - Tiles 16 and 35 marked as non-selectable
   - Starting staging areas defined
   - Posts of Murong defined
   - Vault tile and capture rules configured

## Next Steps

After the database is set up:
1. Start the development server: `npm run dev`
2. The application will automatically seed the Vault of Murong map
3. You can then add additional maps using the Map Creator interface
