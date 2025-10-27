import { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import VaultMap from './components/VaultMap';
import MapSelector from './components/MapSelector';
import { mapLoader, LoadedMap } from './lib/mapLoader';
import { Database } from './types/database';

type MapRow = Database['public']['Tables']['maps']['Row'];

interface TileColors {
  [key: string]: string;
}

const COLORS = [
  { id: 'color1', value: '#3b82f6', name: 'Blue' },
  { id: 'color2', value: '#10b981', name: 'Green' },
  { id: 'color3', value: '#f59e0b', name: 'Amber' },
  { id: 'color4', value: '#ef4444', name: 'Red' },
];

const SELECTED_MAP_KEY = 'selected-map-id';

function App() {
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(COLORS[0].value);
  const [tileColors, setTileColors] = useState<TileColors>({});
  const [loadedMap, setLoadedMap] = useState<LoadedMap | null>(null);
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const [mapLoadError, setMapLoadError] = useState<string | null>(null);

  const selectedMap = loadedMap?.map || null;
  const tiles = loadedMap?.tiles || [];

  useEffect(() => {
    const savedMapId = localStorage.getItem(SELECTED_MAP_KEY);
    if (savedMapId) {
      setSelectedMapId(savedMapId);
    }
  }, []);

  useEffect(() => {
    if (!selectedMapId) {
      setLoadedMap(null);
      setTileColors({});
      setMapLoadError(null);
      return;
    }

    async function loadMapData() {
      setIsLoadingMap(true);
      setMapLoadError(null);
      try {
        const mapData = await mapLoader.loadMap(selectedMapId);

        if (!mapData) {
          setMapLoadError('Map not found');
          setLoadedMap(null);
          setTileColors({});
          return;
        }

        setLoadedMap(mapData);

        const colors = await mapLoader.getTileColors(mapData.map.id);
        setTileColors(colors);
      } catch (error) {
        console.error('Error loading map:', error);
        setMapLoadError(error instanceof Error ? error.message : 'Failed to load map');
        setLoadedMap(null);
        setTileColors({});
      } finally {
        setIsLoadingMap(false);
      }
    }

    loadMapData();
  }, [selectedMapId]);

  const handleTileClick = useCallback(async (tileId: string) => {
    if (!selectedMap || !selectedMapId) return;

    setTileColors(prevColors => {
      const currentTileColor = prevColors[tileId];
      const config = selectedMap.config || {};

      console.log('Tile clicked:', tileId);
      console.log('Current tile color:', currentTileColor);
      console.log('Selected color:', selectedColor);

      if (config.vaultTile && tileId === config.vaultTile && currentTileColor !== selectedColor) {
        const postsOfMurong = Array.isArray(config.postsOfMurong) ? config.postsOfMurong : [];
        const postsRequired = config.postsRequired || 0;

        const postsControlled = postsOfMurong.filter(
          postId => prevColors[postId] === selectedColor
        ).length;

        console.log(`Posts controlled by ${selectedColor}:`, postsControlled);

        if (postsControlled < postsRequired) {
          console.log(`Cannot capture Vault: Need at least ${postsRequired} Posts of Murong`);
          alert(`You must control at least ${postsRequired} Posts of Murong to capture the Vault!`);
          return prevColors;
        }
      }

      const newColor = currentTileColor === selectedColor ? null : selectedColor;

      mapLoader.setTileColor(selectedMapId, tileId, newColor).catch(error => {
        console.error('Error updating tile color:', error);
      });

      const newTileColors = { ...prevColors };
      if (newColor === null) {
        delete newTileColors[tileId];
      } else {
        newTileColors[tileId] = newColor;
      }
      return newTileColors;
    });
  }, [selectedColor, selectedMap, selectedMapId]);

  const colorCounts = useMemo(() => {
    if (!selectedMap) return {};

    const config = selectedMap.config || {};
    const stagingAreas = new Set(Array.isArray(config.startingStagingAreas) ? config.startingStagingAreas : []);

    const counts: { [key: string]: number } = {};
    COLORS.forEach(color => {
      counts[color.value] = Object.entries(tileColors)
        .filter(([tileId, tileColor]) =>
          !stagingAreas.has(tileId) &&
          tileColor === color.value
        ).length;
    });
    return counts;
  }, [tileColors, selectedMap]);

  const handleClearAll = useCallback(async () => {
    if (!selectedMapId || !loadedMap) return;

    const tileIds = Object.keys(tileColors);
    if (tileIds.length === 0) return;

    setTileColors({});

    try {
      await Promise.all(
        tileIds.map(tileId => mapLoader.setTileColor(selectedMapId, tileId, null))
      );
    } catch (error) {
      console.error('Error clearing tiles:', error);
      const colors = await mapLoader.getTileColors(selectedMapId);
      setTileColors(colors);
    }
  }, [selectedMapId, loadedMap, tileColors]);

  const handleSelectMap = useCallback((mapId: string) => {
    setSelectedMapId(mapId);
    localStorage.setItem(SELECTED_MAP_KEY, mapId);
  }, []);

  const handleBackToMapSelector = useCallback(() => {
    setSelectedMapId(null);
    localStorage.removeItem(SELECTED_MAP_KEY);
  }, []);

  if (!selectedMapId) {
    return <MapSelector onSelectMap={handleSelectMap} />;
  }

  if (isLoadingMap) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-xl">Loading map...</p>
        </div>
      </div>
    );
  }

  if (mapLoadError || !loadedMap) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 rounded-xl p-8 border border-red-500/50">
          <h2 className="text-2xl font-bold text-red-400 mb-4">Failed to Load Map</h2>
          <p className="text-slate-300 mb-6">{mapLoadError || 'Map not found'}</p>
          <button
            onClick={handleBackToMapSelector}
            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
          >
            Back to Map Selection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="text-center mb-8">
          <button
            onClick={handleBackToMapSelector}
            className="mb-4 inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors text-sm font-medium border border-slate-700 hover:border-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Map Selection
          </button>
          <h1 className="text-5xl font-bold text-white mb-2">
            {selectedMap.name}
          </h1>
          <p className="text-slate-400 text-lg">
            ARC Map Planning Tool
          </p>
        </div>

        <div className="bg-slate-800 rounded-xl px-5 py-3 mb-8 shadow-2xl border border-slate-700">
          <div className="flex items-center justify-center gap-6">
            <div className="flex items-center gap-6">
              {COLORS.map(color => (
                <div key={color.id} className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedColor(color.value)}
                    className={`w-10 h-10 rounded-lg transition-all duration-200 border-2 ${
                      selectedColor === color.value
                        ? 'ring-2 ring-white shadow-lg border-white scale-110'
                        : 'border-slate-600 hover:scale-105 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: color.value }}
                    aria-label={`Select ${color.name}`}
                  />
                  <div className="flex flex-col">
                    <span className="text-white text-xs font-semibold">{color.name}</span>
                    <span className="text-slate-400 text-xs">{colorCounts[color.value]} tiles</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="h-8 w-px bg-slate-700"></div>
            <button
              onClick={handleClearAll}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium whitespace-nowrap"
            >
              Clear All
            </button>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 shadow-2xl border border-slate-700">
          <VaultMap
            map={selectedMap}
            tiles={tiles}
            selectedColor={selectedColor}
            tileColors={tileColors}
            onTileClick={handleTileClick}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
