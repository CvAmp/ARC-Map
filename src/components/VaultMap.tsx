import { useEffect, useRef, useState } from 'react';
import { MapConfig } from '../config/maps';

interface VaultMapProps {
  mapConfig: MapConfig;
  selectedColor: string;
  tileColors: { [key: string]: string };
  onTileClick: (tileId: string) => void;
}

export default function VaultMap({ mapConfig, tileColors, onTileClick }: VaultMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [svgLoaded, setSvgLoaded] = useState(false);
  const loadingRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || svgLoaded || loadingRef.current) return;

    loadingRef.current = true;

    const loadSVG = async () => {
      try {
        console.log(`Loading SVG: ${mapConfig.svgFilename}`);
        const response = await fetch(`/${mapConfig.svgFilename}`);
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
              );
            }

            const paths = svg.querySelectorAll('path.st2');
            console.log(`Found ${paths.length} clickable tiles`);

            paths.forEach((path, index) => {
              const tileId = `tile-${index}`;
              path.setAttribute('data-tile-id', tileId);

              const element = path as HTMLElement;
              const isNonSelectable = mapConfig.nonSelectableTiles?.has(tileId);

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
  }, [svgLoaded, mapConfig.svgFilename]);

  useEffect(() => {
    if (!containerRef.current || !svgLoaded) return;

    const svg = containerRef.current.querySelector('svg');
    if (!svg) return;

    console.log('Setting up click handlers and updating colors');

    const paths = svg.querySelectorAll('path.st2');
    paths.forEach((path, index) => {
      const tileId = `tile-${index}`;
      const element = path as HTMLElement;
      const isNonSelectable = mapConfig.nonSelectableTiles?.has(tileId);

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
  }, [svgLoaded, tileColors, onTileClick, mapConfig]);

  return (
    <div className="relative bg-slate-800 min-h-[400px]">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-lg">Loading map...</div>
        </div>
      )}
      <div
        ref={containerRef}
        className={`w-full overflow-auto transition-opacity duration-300 ${
          isLoading ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <style>{`
        .tile-clickable {
          cursor: pointer;
          transition: opacity 0.15s ease, filter 0.15s ease;
        }
        .tile-clickable:hover {
          opacity: 0.85;
          filter: brightness(1.1);
        }
        .tile-clickable:active {
          transform: scale(0.98);
        }
      `}</style>
    </div>
  );
}
