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
    const rawRelation = relation === 'Primary Person' 
      ? (language === 'hi' ? 'मुख्य व्यक्ति (स्वयं)' : 'Self (Root)') 
      : (language ? tRel(relation, language) : relation);

    const detailText = node.data.gotra 
      ? `${node.data.gotra} • ${rawRelation}` 
      : rawRelation;

    const isFemale = node.data.gender === 'Female';
    const borderClass = isTarget
      ? 'border-4 border-green-500 ring-4 ring-green-400 shadow-[0_0_20px_rgba(34,197,94,0.95)] animate-green-attention'
      : isPrimary 
        ? 'border-4 border-[#daa520] shadow-[0_0_15px_rgba(218,165,32,0.8)]' 
        : (isFemale ? 'border-2 border-[#9c5163] shadow-lg' : 'border-2 border-[#8b5a2b] shadow-lg');

    const pinBg = isTarget ? '#22c55e' : (isPrimary ? '#daa520' : (isFemale ? '#b86377' : '#8b5a2b'));
    const pinBorder = isTarget ? 'border-green-600' : (isPrimary ? 'border-[#daa520]' : 'border-transparent');
    const badgeClass = isTarget
      ? 'bg-[#f0fdf4] border-2 border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.6)]'
      : (isFemale 
          ? 'bg-[#fdf0f4] border border-[#9c5163] shadow-md' 
          : 'bg-[#fdf5e6] border border-[#8b5a2b] shadow-md');
    const relationClass = isTarget
      ? 'text-green-700 font-black'
      : (isFemale ? 'text-[#a1435a] font-black' : 'text-[#daa520] font-black');
    
    const html = `
      <div class="relative flex flex-col items-center transform -translate-y-1/2 -translate-x-1/2">
        <div class="w-12 h-12 rounded-md ${borderClass} ${isFemale ? 'bg-[#fae6ec]' : 'bg-[#e8dcc4]'} overflow-hidden flex items-center justify-center relative z-10 transition-transform">
          ${hasImage 
            ? `<img src="${node.data.mainImage}" class="w-full h-full object-cover" />`
            : `<span class="${isFemale ? 'text-[#9c5163]' : 'text-[#8b5a2b]'} font-bold text-lg">${initial}</span>`
          }
        </div>
        <!-- Pin point -->
        <div class="w-4 h-4 rotate-45 -mt-3 relative z-0 border-r border-b ${pinBorder}" style="background-color: ${pinBg}"></div>
        <div class="absolute -bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center whitespace-nowrap ${badgeClass} px-2 py-0.5 rounded-sm z-20">
          <span class="font-bold text-[#4a2e12] text-xs leading-tight">${node.data.name}</span>
          <span class="text-[9px] uppercase tracking-widest leading-tight ${relationClass}">${detailText}</span>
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
              <Popup className="ancient-popup" maxWidth={280}>
                <div className={`parchment-card ${node.data.gender === 'Female' ? 'parchment-card-female' : ''} p-3.5 text-[#4a2e12] border-2 border-[#8b5a2b] shadow-xl rounded-sm flex flex-col gap-2 min-w-[210px] max-w-[260px]`}>
                  {/* Header: Photo + Name + Relation */}
                  <div className="flex items-center gap-3 border-b border-[#8b5a2b]/40 pb-2">
                    {node.data.mainImage ? (
                      <img src={node.data.mainImage} alt={node.data.name} className="w-12 h-12 object-cover rounded-sm border-2 border-[#8b5a2b] shadow-sm shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-sm border-2 border-[#8b5a2b] bg-[#e8dcc4] flex items-center justify-center font-bold text-lg text-[#8b5a2b] shrink-0">
                        {node.data.name ? node.data.name.charAt(0).toUpperCase() : '?'}
                      </div>
                    )}
                    <div className="flex flex-col overflow-hidden text-left">
                      <h3 className="font-bold text-base text-[#4a2e12] truncate leading-tight">{node.data.name || t('unknown', language)}</h3>
                      <span className="text-[11px] font-bold text-[#b8860b] uppercase tracking-wider mt-0.5">
                        {relation === 'Primary Person' 
                          ? (language === 'hi' ? 'मुख्य व्यक्ति (स्वयं)' : 'Self (Root Person)') 
                          : tRel(relation, language)}
                      </span>
                    </div>
                  </div>

                  {/* Useful Person Details */}
                  <div className="flex flex-col gap-1 text-xs">
                    {node.data.gotra && (
                      <div className="flex justify-between items-center py-0.5 border-b border-[#8b5a2b]/20">
                        <span className="font-bold text-[#8b5a2b]">{language === 'hi' ? 'गोत्र:' : 'Gotra:'}</span>
                        <span className="font-semibold">{node.data.gotra}</span>
                      </div>
                    )}

                    {(node.data.age || node.data.birthdate || node.data.deathdate) && (
                      <div className="flex justify-between items-center py-0.5 border-b border-[#8b5a2b]/20">
                        <span className="font-bold text-[#8b5a2b]">{language === 'hi' ? 'आयु / तिथि:' : 'Age / Dates:'}</span>
                        <span className="font-semibold text-right">
                          {node.data.age ? `${node.data.age} ${language === 'hi' ? 'वर्ष' : 'yrs'}` : ''}
                          {node.data.birthdate ? ` (*${node.data.birthdate})` : ''}
                          {node.data.deathdate ? ` (†${node.data.deathdate})` : ''}
                        </span>
                      </div>
                    )}

                    {node.data.gender && (
                      <div className="flex justify-between items-center py-0.5 border-b border-[#8b5a2b]/20">
                        <span className="font-bold text-[#8b5a2b]">{language === 'hi' ? 'लिंग:' : 'Gender:'}</span>
                        <span className="font-semibold">{language ? t(node.data.gender.toLowerCase() as any, language) : node.data.gender}</span>
                      </div>
                    )}

                    {node.data.address && (
                      <div className="flex flex-col pt-1">
                        <span className="font-bold text-[11px] text-[#8b5a2b] flex items-center gap-1">
                          📍 {language === 'hi' ? 'मूल स्थान / पता:' : 'Origin / Address:'}
                        </span>
                        <span className="text-xs italic text-[#4a2e12]/90 mt-0.5 leading-snug">{node.data.address}</span>
                      </div>
                    )}

                    {node.data.bodyDescription && (
                      <div className="flex flex-col pt-1 border-t border-[#8b5a2b]/20 mt-1">
                        <span className="font-bold text-[10px] text-[#8b5a2b] uppercase tracking-wider">
                          {language === 'hi' ? 'विवरण:' : 'Description:'}
                        </span>
                        <p className="text-[11px] text-[#4a2e12]/80 italic line-clamp-2 mt-0.5">
                          {node.data.bodyDescription}
                        </p>
                      </div>
                    )}
                  </div>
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
