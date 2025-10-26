import { MapPin } from 'lucide-react';
import { MAPS, MAP_IDS } from '../config/maps';

interface MapSelectorProps {
  onSelectMap: (mapId: string) => void;
}

export default function MapSelector({ onSelectMap }: MapSelectorProps) {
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
          {MAP_IDS.map((mapId) => {
            const map = MAPS[mapId];
            return (
              <button
                key={mapId}
                onClick={() => onSelectMap(mapId)}
                className="bg-slate-800 hover:bg-slate-700 rounded-xl p-8 border-2 border-slate-700 hover:border-blue-500 transition-all duration-200 text-left group shadow-xl hover:shadow-2xl transform hover:scale-105"
              >
                <div className="flex items-start justify-between mb-4">
                  <h2 className="text-2xl font-bold text-white group-hover:text-blue-400 transition-colors">
                    {map.name}
                  </h2>
                  <MapPin className="w-6 h-6 text-slate-500 group-hover:text-blue-400 transition-colors" />
                </div>

                <div className="space-y-2 text-slate-400">
                  <div className="flex justify-between text-sm">
                    <span>Total Tiles:</span>
                    <span className="text-white font-medium">{map.tileCount - (map.nonSelectableTiles?.size || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Starting Areas:</span>
                    <span className="text-white font-medium">{map.startingStagingAreas.size}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Posts of Murong:</span>
                    <span className="text-white font-medium">{map.postsOfMurong.size}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Posts Required:</span>
                    <span className="text-white font-medium">{map.postsRequired}</span>
                  </div>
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
