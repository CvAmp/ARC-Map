import { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import VaultMap from './components/VaultMap';
import MapSelector from './components/MapSelector';
import { MAPS } from './config/maps';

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

  const selectedMap = selectedMapId ? MAPS[selectedMapId] : null;

  useEffect(() => {
    const savedMapId = localStorage.getItem(SELECTED_MAP_KEY);
    if (savedMapId && MAPS[savedMapId]) {
      setSelectedMapId(savedMapId);
    }
  }, []);

  useEffect(() => {
    if (!selectedMapId) {
      setTileColors({});
      return;
    }

    const storageKey = `map-tile-colors-${selectedMapId}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setTileColors(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved colors:', e);
        setTileColors({});
      }
    } else {
      setTileColors({});
    }
  }, [selectedMapId]);

  const handleTileClick = useCallback((tileId: string) => {
    if (!selectedMap) return;

    setTileColors(prevColors => {
      const newTileColors = { ...prevColors };
      const currentTileColor = newTileColors[tileId];

      console.log('Tile clicked:', tileId);
      console.log('Current tile color:', currentTileColor);
      console.log('Selected color:', selectedColor);

      if (tileId === selectedMap.vaultTile && currentTileColor !== selectedColor) {
        const postsControlled = Array.from(selectedMap.postsOfMurong).filter(
          postId => newTileColors[postId] === selectedColor
        ).length;

        console.log(`Posts controlled by ${selectedColor}:`, postsControlled);

        if (postsControlled < selectedMap.postsRequired) {
          console.log(`Cannot capture Vault: Need at least ${selectedMap.postsRequired} Posts of Murong`);
          alert(`You must control at least ${selectedMap.postsRequired} Posts of Murong to capture the Vault!`);
          return prevColors;
        }
      }

      if (currentTileColor === selectedColor) {
        console.log('Removing color from tile');
        delete newTileColors[tileId];
      } else {
        console.log('Applying color to tile');
        newTileColors[tileId] = selectedColor;
      }

      const storageKey = `map-tile-colors-${selectedMapId}`;
      localStorage.setItem(storageKey, JSON.stringify(newTileColors));
      return newTileColors;
    });
  }, [selectedColor, selectedMap, selectedMapId]);

  const colorCounts = useMemo(() => {
    if (!selectedMap) return {};

    const counts: { [key: string]: number } = {};
    COLORS.forEach(color => {
      counts[color.value] = Object.entries(tileColors)
        .filter(([tileId, tileColor]) =>
          !selectedMap.startingStagingAreas.has(tileId) &&
          tileColor === color.value
        ).length;
    });
    return counts;
  }, [tileColors, selectedMap]);

  const handleClearAll = useCallback(() => {
    if (!selectedMapId) return;
    setTileColors({});
    const storageKey = `map-tile-colors-${selectedMapId}`;
    localStorage.removeItem(storageKey);
  }, [selectedMapId]);

  const handleSelectMap = useCallback((mapId: string) => {
    setSelectedMapId(mapId);
    localStorage.setItem(SELECTED_MAP_KEY, mapId);
  }, []);

  const handleBackToMapSelector = useCallback(() => {
    setSelectedMapId(null);
    localStorage.removeItem(SELECTED_MAP_KEY);
  }, []);

  if (!selectedMap) {
    return <MapSelector onSelectMap={handleSelectMap} />;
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
            mapConfig={selectedMap}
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
