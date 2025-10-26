import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Save, Loader2 } from 'lucide-react';
import { mapService } from '../lib/mapService';
import { Database } from '../types/database';

type MapRow = Database['public']['Tables']['maps']['Row'];
type RegionInsert = Database['public']['Tables']['regions']['Insert'];

interface RegionDefinerProps {
  map: MapRow;
  onBack: () => void;
  onComplete: () => void;
}

interface RegionForm {
  name: string;
  tileRanges: string;
}

export default function RegionDefiner({ map, onBack, onComplete }: RegionDefinerProps) {
  const [regions, setRegions] = useState<RegionForm[]>([
    { name: '', tileRanges: '' }
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addRegion = () => {
    setRegions([...regions, { name: '', tileRanges: '' }]);
  };

  const updateRegion = (index: number, field: keyof RegionForm, value: string) => {
    const newRegions = [...regions];
    newRegions[index][field] = value;
    setRegions(newRegions);
  };

  const removeRegion = (index: number) => {
    if (regions.length > 1) {
      setRegions(regions.filter((_, i) => i !== index));
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const parseTileRanges = (rangeString: string): number[] => {
    const tiles: number[] = [];
    const parts = rangeString.split(',').map(s => s.trim());

    for (const part of parts) {
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(n => parseInt(n.trim()));
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let i = start; i <= end; i++) {
            tiles.push(i);
          }
        }
      } else {
        const num = parseInt(part);
        if (!isNaN(num)) {
          tiles.push(num);
        }
      }
    }

    return tiles;
  };

  const validateRegions = (): string | null => {
    const allTileIndices = new Set<number>();
    const regionNames = new Set<string>();

    for (const region of regions) {
      if (!region.name.trim()) {
        return 'All regions must have a name';
      }

      if (regionNames.has(region.name.toLowerCase())) {
        return `Duplicate region name: ${region.name}`;
      }
      regionNames.add(region.name.toLowerCase());

      if (!region.tileRanges.trim()) {
        return `Region "${region.name}" must have tile ranges`;
      }

      const tiles = parseTileRanges(region.tileRanges);
      if (tiles.length === 0) {
        return `Region "${region.name}" has no valid tile ranges`;
      }

      for (const tile of tiles) {
        if (allTileIndices.has(tile)) {
          return `Tile ${tile} is assigned to multiple regions`;
        }
        allTileIndices.add(tile);
      }
    }

    return null;
  };

  const handleSave = async () => {
    const validationError = validateRegions();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      for (let i = 0; i < regions.length; i++) {
        const region = regions[i];
        const tiles = parseTileRanges(region.tileRanges);
        const slug = generateSlug(region.name);

        const regionData: RegionInsert = {
          map_id: map.id,
          name: region.name,
          slug,
          display_order: i,
          svg_filename: `${map.slug}/${slug}.svg`,
          tile_count: tiles.length
        };

        await mapService.createRegion(regionData);
      }

      onComplete();
    } catch (err) {
      console.error('Error saving regions:', err);
      setError(err instanceof Error ? err.message : 'Failed to save regions');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <button
          onClick={onBack}
          disabled={isSaving}
          className="mb-6 inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors text-sm font-medium border border-slate-700 hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="bg-slate-800 rounded-xl p-8 shadow-2xl border border-slate-700">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Define Regions</h1>
            <p className="text-slate-400 mb-4">
              Create custom regions for <span className="text-white font-medium">{map.name}</span>
            </p>
            <div className="bg-slate-700/50 border border-slate-600 rounded-lg p-4 text-sm text-slate-300">
              <p className="mb-2"><strong>Examples:</strong></p>
              <ul className="list-disc list-inside space-y-1">
                <li>Single tiles: <code className="bg-slate-900/50 px-2 py-0.5 rounded">1, 5, 10</code></li>
                <li>Ranges: <code className="bg-slate-900/50 px-2 py-0.5 rounded">1-10, 15-20</code></li>
                <li>Mixed: <code className="bg-slate-900/50 px-2 py-0.5 rounded">1-5, 8, 12-15, 20</code></li>
              </ul>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {regions.map((region, index) => (
              <div key={index} className="bg-slate-700 rounded-lg p-4 border border-slate-600">
                <div className="flex items-start gap-4">
                  <div className="flex-1 space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">
                        Region Name
                      </label>
                      <input
                        type="text"
                        value={region.name}
                        onChange={(e) => updateRegion(index, 'name', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., Northern Territory"
                        disabled={isSaving}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">
                        Tile Ranges
                      </label>
                      <input
                        type="text"
                        value={region.tileRanges}
                        onChange={(e) => updateRegion(index, 'tileRanges', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., 1-10, 15-20"
                        disabled={isSaving}
                      />
                    </div>
                  </div>
                  {regions.length > 1 && (
                    <button
                      onClick={() => removeRegion(index)}
                      disabled={isSaving}
                      className="mt-6 px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={addRegion}
            disabled={isSaving}
            className="w-full mb-6 py-2 px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2 border border-slate-600 hover:border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Add Region
          </button>

          {error && (
            <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-lg p-4">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving Regions...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save Regions
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
