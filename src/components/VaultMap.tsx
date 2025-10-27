import { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { Database } from '../types/database';

type MapRow = Database['public']['Tables']['maps']['Row'];
type TileRow = Database['public']['Tables']['tiles']['Row'];

interface VaultMapProps {
  map: MapRow;
  tiles: TileRow[];
  selectedColor: string;
  tileColors: { [key: string]: string };
  onTileClick: (tileId: string) => void;
}

export default function VaultMap({ map, tiles, tileColors, onTileClick }: VaultMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [svgLoaded, setSvgLoaded] = useState(false);
  const loadingRef = useRef(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!containerRef.current || svgLoaded || loadingRef.current) return;

    loadingRef.current = true;

    const loadSVG = async () => {
      try {
        const svgFilename = map.svg_filename.split('/').pop();
        console.log(`Loading SVG: ${svgFilename}`);
        const response = await fetch(`/${svgFilename}`);
        const svgText = await response.text();

        if (containerRef.current && !svgLoaded) {
          containerRef.current.innerHTML = svgText;

          const svg = containerRef.current.querySelector('svg');
          if (svg) {
            svg.setAttribute('class', 'w-full h-auto');
            svg.style.background = 'transparent';

            const styleElement = svg.querySelector('style');
            if (styleElement && styleElement.textContent) {
              styleElement.textContent = styleElement.textContent.replace(
                /\.st2\s*\{[^}]*fill:\s*#[0-9a-fA-F]{6};[^}]*\}/g,
                '.st2 { stroke: #000; stroke-miterlimit: 10; }'
              ).replace(
                /\.st3\s*\{[^}]*fill:\s*#[0-9a-fA-F]{6};[^}]*\}/g,
                '.st3 { stroke: #000; stroke-miterlimit: 10; }'
              );
            }

            const paths = svg.querySelectorAll('path.st2, path.st3');
            console.log(`Found ${paths.length} clickable tiles`);

            const nonClickableElements = svg.querySelectorAll('rect.st1, path.st4');
            nonClickableElements.forEach((element) => {
              const el = element as HTMLElement;
              el.style.cursor = 'default';
              el.style.pointerEvents = 'none';
            });

            paths.forEach((path, index) => {
              const tileId = `tile-${index}`;
              path.setAttribute('data-tile-id', tileId);

              const element = path as HTMLElement;
              const tile = tiles.find(t => t.tile_index === index);
              const isNonSelectable = tile && !tile.is_selectable;

              if (!isNonSelectable) {
                path.classList.add('tile-clickable');
              }

              element.style.fill = '#8c755a';
            });

            console.log('SVG loaded and tiles initialized');
            setSvgLoaded(true);
            setIsLoading(false);
          }
        }
      } catch (error) {
        console.error('Failed to load SVG:', error);
        loadingRef.current = false;
        setIsLoading(false);
      }
    };

    loadSVG();
  }, [svgLoaded, map.svg_filename, tiles]);

  useEffect(() => {
    if (!containerRef.current || !svgLoaded) return;

    const svg = containerRef.current.querySelector('svg');
    if (!svg) return;

    console.log('Setting up click handlers and updating colors');

    const paths = svg.querySelectorAll('path.st2, path.st3');
    paths.forEach((path, index) => {
      const tileId = `tile-${index}`;
      const element = path as HTMLElement;
      const tile = tiles.find(t => t.tile_index === index);
      const isNonSelectable = tile && !tile.is_selectable;

      element.style.fill = tileColors[tileId] || '#8c755a';

      const existingHandler = (path as any)._clickHandler;
      if (existingHandler) {
        path.removeEventListener('click', existingHandler);
      }

      if (!isNonSelectable) {
        const clickHandler = (e: Event) => {
          e.preventDefault();
          e.stopPropagation();
          console.log(`Tile ${tileId} clicked`);
          onTileClick(tileId);
        };

        (path as any)._clickHandler = clickHandler;
        path.addEventListener('click', clickHandler);
      }
    });

    return () => {
      paths.forEach((path) => {
        const existingHandler = (path as any)._clickHandler;
        if (existingHandler) {
          path.removeEventListener('click', existingHandler);
        }
      });
    };
  }, [svgLoaded, tileColors, onTileClick, tiles]);

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - 0.25, 0.5));
  };

  const handleResetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale(prev => Math.max(0.5, Math.min(3, prev + delta)));
  };

  return (
    <div className="relative bg-slate-800 min-h-[400px]">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-lg">Loading map...</div>
        </div>
      )}

      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={handleZoomIn}
          className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded-lg shadow-lg transition-colors"
          title="Zoom In"
        >
          <ZoomIn size={20} />
        </button>
        <button
          onClick={handleZoomOut}
          className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded-lg shadow-lg transition-colors"
          title="Zoom Out"
        >
          <ZoomOut size={20} />
        </button>
        <button
          onClick={handleResetZoom}
          className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded-lg shadow-lg transition-colors"
          title="Reset View"
        >
          <Maximize2 size={20} />
        </button>
      </div>

      <div
        className={`w-full h-full overflow-hidden transition-opacity duration-100 ${
          isLoading ? 'opacity-0' : 'opacity-100'
        } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div
          ref={svgWrapperRef}
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out'
          }}
        >
          <div
            ref={containerRef}
            className="w-full"
          />
        </div>
      </div>

      <style>{`
        .tile-clickable {
          cursor: pointer;
          transition: opacity 0.05s ease, filter 0.05s ease;
        }
        .tile-clickable:hover {
          opacity: 0.9;
          filter: brightness(1.05);
        }
        .tile-clickable:active {
          transform: scale(0.99);
        }
      `}</style>
    </div>
  );
}
