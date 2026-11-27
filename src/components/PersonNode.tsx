import React, { useState } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { PersonData, RelationType } from '../types';
import { Plus, Anchor } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';

const PersonNode: React.FC<NodeProps<PersonData>> = ({ id, data, selected }) => {
  const { language } = useLanguage();
  const [showButtons, setShowButtons] = useState(false);

  const isTourAction = !!(data.allowedTourAction && data.allowedTourAction !== 'any' && data.allowedTourAction !== 'click-node');
  const shouldShowButtons = (showButtons || selected || isTourAction) && !data.isFaded;
  const isFemale = data.gender === 'Female';

  const handleCardClick = () => {
    // In tour mode: step 0 requires clicking the node to reveal buttons
    if (data.allowedTourAction === 'click-node') {
      setShowButtons(true);
      if (data.onTourAction) {
        data.onTourAction('click-node');
      }
      return;
    }

    // In tour mode: step 4 requires clicking the card to view details
    if (data.allowedTourAction === 'view-node') {
      if (data.onTourAction) {
        data.onTourAction('view-node');
      }
      if (data.onView) data.onView(id);
      return;
    }

    // Normal mode
    if (data.onNodeClick) {
      data.onNodeClick(id);
    }

    if (showButtons) {
      if (data.onView) {
        data.onView(id);
      }
    } else {
      setShowButtons(true);
    }
  };

  const handleAdd = (e: React.MouseEvent, type: 'top' | 'bottom' | 'left' | 'right') => {
    e.stopPropagation();

    // Tour mode: advance tour when corresponding plus button is clicked
    if (data.allowedTourAction && data.allowedTourAction !== 'any') {
      if (type === 'top' && data.allowedTourAction === 'top-plus') {
        if (data.onTourAction) data.onTourAction('top-plus');
        return;
      }
      if ((type === 'left' || type === 'right') && data.allowedTourAction === 'side-plus') {
        if (data.onTourAction) data.onTourAction('side-plus');
        return;
      }
      if (type === 'bottom' && data.allowedTourAction === 'bottom-plus') {
        if (data.onTourAction) data.onTourAction('bottom-plus');
        return;
      }
    }

    if (data.onAddRelation) {
      let relType: RelationType = 'Parent';
      if (type === 'top') relType = 'Parent';
      if (type === 'bottom') relType = 'Child';
      if (type === 'left' || type === 'right') relType = 'Sibling';
      data.onAddRelation(id, relType, type);
    }
  };

  const handleSetPrimary = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data.onSetPrimary) {
      data.onSetPrimary(id);
    }
  };

  return (
    <div 
      data-tour={data.isTourTarget ? 'node-me' : undefined}
      className={`relative w-48 parchment-card transition-all duration-500 animate-pop-in z-10 cursor-pointer
        ${isFemale ? 'parchment-card-female' : ''}
        ${selected ? 'ring-2 ring-yellow-600 scale-105' : ''} 
        ${data.isTarget ? 'glow-target-green ring-8 ring-green-500 scale-[1.15] z-30' : ''}
        ${data.isFaded ? 'opacity-30 grayscale-[60%]' : 'opacity-100'}
        ${data.isPrimary ? 'border-[#daa520] border-4' : ''}
      `}
      onClick={handleCardClick}
    >
      <Handle type="target" position={Position.Top} id="top" className="opacity-0 w-8 h-8 -top-4" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="opacity-0 w-8 h-8 -bottom-4" />
      <Handle type="source" position={Position.Left} id="left" className="opacity-0 w-8 h-8 -left-4" />
      <Handle type="source" position={Position.Right} id="right" className="opacity-0 w-8 h-8 -right-4" />

      {/* Action Buttons */}
      {shouldShowButtons && (
        <>
          {(!data.allowedTourAction || data.allowedTourAction === 'any' || data.allowedTourAction === 'top-plus') && (
            <button 
              data-tour={data.allowedTourAction === 'top-plus' ? 'top-plus' : undefined}
              onClick={(e) => handleAdd(e, 'top')} 
              className={`absolute -top-4 left-1/2 -translate-x-1/2 bg-[#8b5a2b] text-[#f4ecd8] border-2 border-[#5c3a18] rounded-full p-1.5 shadow-md hover:bg-[#a0522d] hover:scale-110 transition-transform z-20 cursor-pointer ${
                data.allowedTourAction === 'top-plus' ? 'ring-4 ring-amber-400 scale-110' : ''
              }`} 
              title="Add Parent"
            >
              <Plus size={16} strokeWidth={3} />
            </button>
          )}

          {(!data.allowedTourAction || data.allowedTourAction === 'any' || data.allowedTourAction === 'bottom-plus') && (
            <button 
              data-tour={data.allowedTourAction === 'bottom-plus' ? 'bottom-plus' : undefined}
              onClick={(e) => handleAdd(e, 'bottom')} 
              className={`absolute -bottom-4 left-1/2 -translate-x-1/2 bg-[#8b5a2b] text-[#f4ecd8] border-2 border-[#5c3a18] rounded-full p-1.5 shadow-md hover:bg-[#a0522d] hover:scale-110 transition-transform z-20 cursor-pointer ${
                data.allowedTourAction === 'bottom-plus' ? 'ring-4 ring-amber-400 scale-110' : ''
              }`} 
              title="Add Child"
            >
              <Plus size={16} strokeWidth={3} />
            </button>
          )}

          {(!data.allowedTourAction || data.allowedTourAction === 'any' || data.allowedTourAction === 'side-plus') && (
            <>
              <button 
                data-tour={data.allowedTourAction === 'side-plus' ? 'left-plus' : undefined}
                onClick={(e) => handleAdd(e, 'left')} 
                className={`absolute top-1/2 -left-4 -translate-y-1/2 bg-[#8b5a2b] text-[#f4ecd8] border-2 border-[#5c3a18] rounded-full p-1.5 shadow-md hover:bg-[#a0522d] hover:scale-110 transition-transform z-20 cursor-pointer ${
                  data.allowedTourAction === 'side-plus' ? 'ring-4 ring-amber-400 scale-110' : ''
                }`} 
                title="Add Sibling/Partner"
              >
                <Plus size={16} strokeWidth={3} />
              </button>
              <button 
                onClick={(e) => handleAdd(e, 'right')} 
                className={`absolute top-1/2 -right-4 -translate-y-1/2 bg-[#8b5a2b] text-[#f4ecd8] border-2 border-[#5c3a18] rounded-full p-1.5 shadow-md hover:bg-[#a0522d] hover:scale-110 transition-transform z-20 cursor-pointer ${
                  data.allowedTourAction === 'side-plus' ? 'ring-4 ring-amber-400 scale-110' : ''
                }`} 
                title="Add Sibling/Partner"
              >
                <Plus size={16} strokeWidth={3} />
              </button>
            </>
          )}
        </>
      )}

      {/* Primary Anchor Button */}
      {(showButtons || selected) && !data.isFaded && (
        <button onClick={handleSetPrimary} className="absolute -top-3 -left-3 bg-[#fdf5e6] text-[#8b5a2b] border-2 border-[#8b5a2b] rounded-full p-1.5 shadow-md hover:bg-[#f4ecd8] hover:scale-110 transition-transform z-20 cursor-pointer" title={t('setPrimary', language)}>
          <Anchor size={14} strokeWidth={2.5} />
        </button>
      )}

      {data.isPrimary && (
        <div className="absolute -top-2 -left-2 text-[#daa520] z-30" title="Primary Node">
          <Anchor size={20} fill="#daa520" stroke="#5c3a18" />
        </div>
      )}

      {/* Node Content */}
      <div className="flex flex-col items-center p-3.5 text-center">
        <div className={`w-24 h-24 rounded-md mb-2 p-0.5 border-2 shadow-sm relative ${
          isFemale ? 'bg-[#fef4f7] border-[#9c5163]/70' : 'bg-[#fdf5e6] border-[#8b5a2b]/70'
        }`}>
          <div className={`w-full h-full rounded-sm overflow-hidden border ${
            isFemale ? 'bg-[#fae6ec] border-[#9c5163]/25' : 'bg-[#e8dcc4] border-[#8b5a2b]/20'
          }`}>
            {data.mainImage ? (
              <img src={data.mainImage} alt={data.name} className="w-full h-full object-cover" />
            ) : (
              <div className={`w-full h-full flex items-center justify-center font-bold text-2xl ${
                isFemale ? 'text-[#9c5163]' : 'text-[#8b5a2b]'
              }`}>
                {data.name ? data.name.charAt(0).toUpperCase() : '?'}
              </div>
            )}
          </div>
        </div>
        
        <div className="w-3/4 h-[2px] bg-gradient-to-r from-transparent via-[#8b5a2b] to-transparent mb-2 opacity-60"></div>
        
        <div className="font-bold text-[#4a2e12] text-base w-full break-words tracking-wide">
          {data.name || 'Unknown'}
        </div>
        
        {data.gotra && (
          <div className="text-xs font-bold text-[#daa520] tracking-widest uppercase mt-1 border-b border-[#8b5a2b] border-opacity-30 pb-1">
            {data.gotra}
          </div>
        )}
        
        {(data.age || data.birthdate || data.deathdate || data.gender) && (
          <div className="text-xs text-[#8b5a2b] mt-1.5 font-medium flex flex-col items-center">
            {data.gender && <span className="italic">{data.gender}</span>}
            <span>{data.age ? `${data.age} yrs` : ''} {data.age && data.birthdate ? '•' : ''} {data.birthdate}</span>
            {data.deathdate && (
              <span className="text-[11px] text-[#4a2e12]/80 font-bold mt-0.5">† {data.deathdate}</span>
            )}
          </div>
        )}

        {(data.latitude || data.longitude) && (
          <div className="text-[10px] text-[#a0522d] mt-1 opacity-70">
            📍 {data.latitude}, {data.longitude}
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonNode;
