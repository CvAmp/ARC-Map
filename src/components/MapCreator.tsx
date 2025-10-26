import { useState, useRef } from 'react';
import { Upload, ArrowLeft, Loader2 } from 'lucide-react';
import { mapService } from '../lib/mapService';
import { storageService } from '../lib/storageService';

interface MapCreatorProps {
  onBack: () => void;
  onMapCreated: (mapId: string) => void;
}

export default function MapCreator({ onBack, onMapCreated }: MapCreatorProps) {
  const [mapName, setMapName] = useState('');
  const [description, setDescription] = useState('');
  const [svgFile, setSvgFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'image/svg+xml') {
        setError('Please select an SVG file');
        return;
      }
      if (file.size > 50 * 1024 * 1024) {
        setError('File size must be less than 50MB');
        return;
      }
      setSvgFile(file);
      setError(null);
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!mapName || !svgFile) {
      setError('Please provide a map name and SVG file');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const slug = generateSlug(mapName);
      const svgFilename = `${slug}/full-map.svg`;

      await storageService.uploadSVG(svgFile, svgFilename);

      const mapData = await mapService.createMap({
        name: mapName,
        slug,
        description: description || null,
        svg_filename: svgFilename,
        total_tiles: 0,
        config: {}
      });

      if (mapData) {
        onMapCreated(mapData.id);
      }
    } catch (err) {
      console.error('Error creating map:', err);
      setError(err instanceof Error ? err.message : 'Failed to create map');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <button
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors text-sm font-medium border border-slate-700 hover:border-slate-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="bg-slate-800 rounded-xl p-8 shadow-2xl border border-slate-700">
          <h1 className="text-3xl font-bold text-white mb-2">Create New Map</h1>
          <p className="text-slate-400 mb-8">
            Upload an SVG file to create a new game map
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Map Name *
              </label>
              <input
                type="text"
                value={mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter map name"
                required
                disabled={isUploading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Enter map description"
                rows={3}
                disabled={isUploading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                SVG File *
              </label>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-600 rounded-lg p-8 text-center cursor-pointer hover:border-slate-500 transition-colors"
              >
                <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                {svgFile ? (
                  <div>
                    <p className="text-white font-medium mb-1">{svgFile.name}</p>
                    <p className="text-slate-400 text-sm">
                      {(svgFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-white font-medium mb-1">
                      Click to upload SVG file
                    </p>
                    <p className="text-slate-400 text-sm">
                      Maximum file size: 50MB
                    </p>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".svg,image/svg+xml"
                onChange={handleFileSelect}
                className="hidden"
                disabled={isUploading}
              />
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isUploading || !mapName || !svgFile}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating Map...
                </>
              ) : (
                'Create Map'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
