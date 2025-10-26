import { useState, useEffect } from 'react';
import { MapPin, Loader2 } from 'lucide-react';
import { mapLoader, MapListItem } from '../lib/mapLoader';

interface MapSelectorProps {
  onSelectMap: (mapId: string) => void;
}

export default function MapSelector({ onSelectMap }: MapSelectorProps) {
  const [maps, setMaps] = useState<MapListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadMaps() {
      setIsLoading(true);
      setError(null);
      try {
        const availableMaps = await mapLoader.getAvailableMaps();
        setMaps(availableMaps);
      } catch (err) {
        console.error('Failed to load maps:', err);
        setError(err instanceof Error ? err.message : 'Failed to load maps');
      } finally {
        setIsLoading(false);
      }
    }
    loadMaps();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-xl">Loading maps...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-slate-800 rounded-xl p-8 border border-red-500/50">
          <h2 className="text-2xl font-bold text-red-400 mb-4">Database Setup Required</h2>
          <p className="text-slate-300 mb-4">{error}</p>
          <div className="bg-slate-900 rounded-lg p-4 mb-4">
            <p className="text-slate-400 text-sm mb-2">To set up the database:</p>
            <ol className="list-decimal list-inside text-slate-400 text-sm space-y-1">
              <li>Open your Supabase Dashboard</li>
              <li>Navigate to SQL Editor</li>
              <li>Run the migration from <code className="bg-slate-800 px-2 py-0.5 rounded">supabase_migration.sql</code></li>
              <li>Refresh this page</li>
            </ol>
          </div>
          <p className="text-slate-400 text-sm">
            See <code className="bg-slate-900 px-2 py-0.5 rounded">SETUP_INSTRUCTIONS.md</code> for detailed instructions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <MapPin className="w-12 h-12 text-blue-400" />
            <h1 className="text-5xl font-bold text-white">
              ARC Map Planning Tool
            </h1>
          </div>
          <p className="text-slate-400 text-xl">
            Select a map to begin planning
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {maps.map((map) => {
            const config = map.config || {};
            const startingAreas = Array.isArray(config.startingStagingAreas) ? config.startingStagingAreas.length : 0;
            const posts = Array.isArray(config.postsOfMurong) ? config.postsOfMurong.length : 0;
            const postsRequired = config.postsRequired || 0;

            return (
              <button
                key={map.id}
                onClick={() => onSelectMap(map.id)}
                className="bg-slate-800 hover:bg-slate-700 rounded-xl p-8 border-2 border-slate-700 hover:border-blue-500 transition-all duration-200 text-left group shadow-xl hover:shadow-2xl transform hover:scale-105"
              >
                <div className="flex items-start justify-between mb-4">
                  <h2 className="text-2xl font-bold text-white group-hover:text-blue-400 transition-colors">
                    {map.name}
                  </h2>
                  <MapPin className="w-6 h-6 text-slate-500 group-hover:text-blue-400 transition-colors" />
                </div>

                {map.description && (
                  <p className="text-slate-400 text-sm mb-4">{map.description}</p>
                )}

                <div className="space-y-2 text-slate-400">
                  <div className="flex justify-between text-sm">
                    <span>Total Tiles:</span>
                    <span className="text-white font-medium">{map.selectable_tiles}</span>
                  </div>
                  {startingAreas > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Starting Areas:</span>
                      <span className="text-white font-medium">{startingAreas}</span>
                    </div>
                  )}
                  {posts > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Posts of Murong:</span>
                      <span className="text-white font-medium">{posts}</span>
                    </div>
                  )}
                  {postsRequired > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Posts Required:</span>
                      <span className="text-white font-medium">{postsRequired}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 text-blue-400 text-sm font-medium group-hover:text-blue-300 transition-colors">
                  Click to select →
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
