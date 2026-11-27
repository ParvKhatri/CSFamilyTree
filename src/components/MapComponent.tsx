import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Node, Edge } from 'reactflow';
import type { PersonData } from '../types';
import { determineRelationLabel } from '../utils/relationFinder';
import { useLanguage } from '../LanguageContext';
import { t, tRel } from '../i18n';

interface MapComponentProps {
  nodes: Node<PersonData>[];
  edges: Edge[];
  primaryNodeId: string;
  foundNodeIds?: Set<string>;
}

const MapComponent: React.FC<MapComponentProps> = ({ nodes, edges, primaryNodeId, foundNodeIds }) => {
  const { language } = useLanguage();
  
  const mappedNodes = useMemo(() => nodes.filter(n => {
    const lat = parseFloat(n.data.latitude || '');
    const lon = parseFloat(n.data.longitude || '');
    return !isNaN(lat) && !isNaN(lon);
  }), [nodes]);

  const center: [number, number] = useMemo(() => {
    if (foundNodeIds && foundNodeIds.size > 0) {
      const targetWithCoords = mappedNodes.find(n => foundNodeIds.has(n.id));
      if (targetWithCoords) {
        return [parseFloat(targetWithCoords.data.latitude!), parseFloat(targetWithCoords.data.longitude!)];
      }
    }
    return mappedNodes.length > 0 
      ? [parseFloat(mappedNodes[0].data.latitude!), parseFloat(mappedNodes[0].data.longitude!)]
      : [20, 0];
  }, [mappedNodes, foundNodeIds]);

  // Creates a custom HTML icon for each person
  const createPersonIcon = (node: Node<PersonData>, relation: string) => {
    const hasImage = !!node.data.mainImage;
    const initial = node.data.name ? node.data.name.charAt(0).toUpperCase() : '?';
    const isPrimary = node.id === primaryNodeId;
    const isTarget = !!(foundNodeIds && foundNodeIds.has(node.id));
    const displayRelation = relation === 'Primary Person' ? (language ? t('findOrigin', language) : 'ME') : (language ? tRel(relation, language) : relation);

    const borderClass = isTarget
      ? 'border-4 border-green-500 ring-4 ring-green-400 shadow-[0_0_20px_rgba(34,197,94,0.95)] animate-green-attention'
      : isPrimary 
        ? 'border-4 border-[#daa520] shadow-[0_0_15px_rgba(218,165,32,0.8)]' 
        : 'border-2 border-[#8b5a2b] shadow-lg';

    const pinBg = isTarget ? '#22c55e' : (isPrimary ? '#daa520' : '#8b5a2b');
    const pinBorder = isTarget ? 'border-green-600' : (isPrimary ? 'border-[#daa520]' : 'border-transparent');
    const badgeClass = isTarget
      ? 'bg-[#f0fdf4] border-2 border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.6)]'
      : 'bg-[#fdf5e6] border border-[#8b5a2b] shadow-md';
    const relationClass = isTarget
      ? 'text-green-700 font-black'
      : 'text-[#daa520] font-black';
    
    const html = `
      <div class="relative flex flex-col items-center transform -translate-y-1/2 -translate-x-1/2">
        <div class="w-12 h-12 rounded-md ${borderClass} bg-[#e8dcc4] overflow-hidden flex items-center justify-center relative z-10 transition-transform">
          ${hasImage 
            ? `<img src="${node.data.mainImage}" class="w-full h-full object-cover" />`
            : `<span class="text-[#8b5a2b] font-bold text-lg">${initial}</span>`
          }
        </div>
        <!-- Pin point -->
        <div class="w-4 h-4 rotate-45 -mt-3 relative z-0 border-r border-b ${pinBorder}" style="background-color: ${pinBg}"></div>
        <div class="absolute -bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center whitespace-nowrap ${badgeClass} px-2 py-0.5 rounded-sm z-20">
          <span class="font-bold text-[#4a2e12] text-xs leading-tight">${node.data.name}</span>
          <span class="text-[9px] uppercase tracking-widest leading-tight ${relationClass}">${displayRelation}</span>
        </div>
      </div>
    `;

    return L.divIcon({
      html,
      className: 'custom-leaflet-icon',
      iconSize: [48, 48],
      iconAnchor: [24, 24],
      popupAnchor: [0, -24],
    });
  };

  return (
    <div className="absolute inset-0 z-30">
      <MapContainer center={center} zoom={5} style={{ height: '100%', width: '100%' }}>
        {import.meta.env.VITE_MAPBOX_API_KEY && import.meta.env.VITE_MAPBOX_API_KEY !== 'your_mapbox_api_key_here' ? (
          <TileLayer
            className="map-ancient-filter"
            url={`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${import.meta.env.VITE_MAPBOX_API_KEY}`}
            attribution='Map data &copy; <a href="https://www.mapbox.com/">Mapbox</a>'
          />
        ) : (
          <TileLayer
            className="map-ancient-filter"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
        )}
        {mappedNodes.map(node => {
          const lat = parseFloat(node.data.latitude!);
          const lon = parseFloat(node.data.longitude!);
          const relation = determineRelationLabel(nodes, edges, primaryNodeId, node.id);

          return (
            <Marker 
              key={node.id} 
              position={[lat, lon]}
              icon={createPersonIcon(node, relation)}
              zIndexOffset={foundNodeIds?.has(node.id) ? 2000 : (node.id === primaryNodeId ? 1000 : 0)}
            >
              <Popup className="ancient-popup">
                <div className="parchment-card p-3 text-center text-[#4a2e12] border border-[#8b5a2b] min-w-[150px]">
                  <h3 className="font-bold text-lg mb-1">{node.data.name || t('unknown', language)}</h3>
                  <div className="text-sm font-bold text-[#daa520] uppercase tracking-widest mb-1 border-b border-[#8b5a2b] pb-1">{relation === 'Primary Person' ? t('findOrigin', language) : tRel(relation, language)}</div>
                  <p className="text-xs italic mt-1">{node.data.address || t('unknownOrigin', language)}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapComponent;
