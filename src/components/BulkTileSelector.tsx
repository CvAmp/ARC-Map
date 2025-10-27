import { useState } from 'react';
import { ChevronDown, ChevronUp, Play, Download, Upload, Grid3x3, Square, Circle } from 'lucide-react';

interface BulkTileSelectorProps {
  onSelectTiles: (tileIds: string[]) => void;
  onExportState: () => string;
  onImportState: (state: string) => void;
  selectedColor: string;
}

const PATTERN_PRESETS = {
  corners: [0, 9, 90, 99],
  topEdge: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  bottomEdge: [90, 91, 92, 93, 94, 95, 96, 97, 98, 99],
  leftEdge: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90],
  rightEdge: [9, 19, 29, 39, 49, 59, 69, 79, 89, 99],
  allEdges: [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
    10, 19, 20, 29, 30, 39, 40, 49, 50, 59, 60, 69, 70, 79, 80, 89,
    90, 91, 92, 93, 94, 95, 96, 97, 98, 99
  ],
  center: [44, 45, 54, 55],
};

export default function BulkTileSelector({
  onSelectTiles,
  onExportState,
  onImportState,
  selectedColor,
}: BulkTileSelectorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputText, setInputText] = useState('');
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const parseTileNumbers = (text: string): number[] => {
    const numbers: number[] = [];
    const lines = text.split(/[\n,;\s]+/).filter(line => line.trim());

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.includes('-')) {
        const [start, end] = trimmed.split('-').map(n => parseInt(n.trim()));
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
            numbers.push(i);
          }
        }
      } else {
        const num = parseInt(trimmed);
        if (!isNaN(num)) {
          numbers.push(num);
        }
      }
    }

    return [...new Set(numbers)];
  };

  const handleApplyBulk = () => {
    const numbers = parseTileNumbers(inputText);
    if (numbers.length === 0) {
      showMessage('No valid tile numbers found', 'error');
      return;
    }

    const tileIds = numbers.map(n => `tile-${n}`);
    onSelectTiles(tileIds);
    showMessage(`Applied color to ${numbers.length} tiles`, 'success');
  };

  const handleApplyRange = () => {
    const start = parseInt(rangeStart);
    const end = parseInt(rangeEnd);

    if (isNaN(start) || isNaN(end)) {
      showMessage('Please enter valid range numbers', 'error');
      return;
    }

    const numbers: number[] = [];
    for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
      numbers.push(i);
    }

    const tileIds = numbers.map(n => `tile-${n}`);
    onSelectTiles(tileIds);
    showMessage(`Applied color to ${numbers.length} tiles (${Math.min(start, end)}-${Math.max(start, end)})`, 'success');
  };

  const handleExport = () => {
    const state = onExportState();
    navigator.clipboard.writeText(state).then(() => {
      showMessage('State copied to clipboard', 'success');
    }).catch(() => {
      showMessage('Failed to copy to clipboard', 'error');
    });
  };

  const handleImport = () => {
    navigator.clipboard.readText().then((text) => {
      try {
        onImportState(text);
        showMessage('State imported successfully', 'success');
      } catch (error) {
        showMessage('Failed to import state', 'error');
      }
    }).catch(() => {
      showMessage('Failed to read from clipboard', 'error');
    });
  };

  const handleApplyPattern = (pattern: number[]) => {
    const tileIds = pattern.map(n => `tile-${n}`);
    onSelectTiles(tileIds);
    showMessage(`Applied pattern to ${pattern.length} tiles`, 'success');
  };

  return (
    <div className="bg-slate-800 rounded-xl shadow-2xl border border-slate-700 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-5 py-3 flex items-center justify-between hover:bg-slate-700/50 transition-colors"
      >
        <span className="text-white font-semibold">Bulk Tile Operations</span>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-slate-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400" />
        )}
      </button>

      {isExpanded && (
        <div className="p-5 space-y-4 border-t border-slate-700">
          {message && (
            <div
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                message.type === 'success'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/50'
                  : 'bg-red-500/20 text-red-400 border border-red-500/50'
              }`}
            >
              {message.text}
            </div>
          )}

          <div>
            <label className="block text-slate-300 text-sm font-medium mb-2">
              Bulk Selection (comma, space, or line-separated)
            </label>
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Example: 1, 2, 3, 10-20, 46, 50-55"
              className="w-full px-3 py-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-blue-500 focus:outline-none resize-none"
              rows={3}
            />
            <button
              onClick={handleApplyBulk}
              className="mt-2 w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              Apply to Tiles
            </button>
          </div>

          <div className="border-t border-slate-700 pt-4">
            <label className="block text-slate-300 text-sm font-medium mb-2">
              Range Selection
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                placeholder="Start"
                className="flex-1 px-3 py-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-blue-500 focus:outline-none"
              />
              <span className="text-slate-400 flex items-center">to</span>
              <input
                type="number"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                placeholder="End"
                className="flex-1 px-3 py-2 bg-slate-700 text-white rounded-lg border border-slate-600 focus:border-blue-500 focus:outline-none"
              />
              <button
                onClick={handleApplyRange}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
              >
                <Play className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-4">
            <label className="block text-slate-300 text-sm font-medium mb-2">
              Pattern Presets (10x10 grid)
            </label>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.corners)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
              >
                <Grid3x3 className="w-4 h-4" />
                Corners
              </button>
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.center)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
              >
                <Circle className="w-4 h-4" />
                Center
              </button>
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.allEdges)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4" />
                All Edges
              </button>
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.topEdge)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Top Edge
              </button>
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.bottomEdge)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Bottom Edge
              </button>
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.leftEdge)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Left Edge
              </button>
              <button
                onClick={() => handleApplyPattern(PATTERN_PRESETS.rightEdge)}
                className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Right Edge
              </button>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-4 flex gap-2">
            <button
              onClick={handleExport}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export State
            </button>
            <button
              onClick={handleImport}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              Import State
            </button>
          </div>

          <div className="bg-slate-700/50 rounded-lg p-3 text-xs text-slate-400">
            <p className="font-semibold text-slate-300 mb-1">Tips:</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Use ranges: 1-10 selects tiles 1 through 10</li>
              <li>Mix formats: 1, 5-10, 15, 20-25</li>
              <li>Export saves all current tile colors</li>
              <li>Import restores a previously exported state</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
