import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  applyNodeChanges, 
  applyEdgeChanges,
  ConnectionMode,
  ReactFlowProvider,
  useReactFlow
} from 'reactflow';
import type { 
  Node, 
  Edge, 
  NodeChange,
  EdgeChange
} from 'reactflow';
import 'reactflow/dist/style.css';
import { v4 as uuidv4 } from 'uuid';
import { get, set } from 'idb-keyval';
import JSZip from 'jszip';

import type { PersonData, RelationType } from './types';
import PersonNode from './components/PersonNode';
import AddMemberModal from './components/AddMemberModal';
import FindMenu from './components/FindMenu';
import SeekModal from './components/SeekModal';
import ConfirmModal from './components/ConfirmModal';
import MapComponent from './components/MapComponent';
import LanguageSelector from './components/LanguageSelector';
import SplashScreen from './components/SplashScreen';
import SettingsModal from './components/SettingsModal';
import ViewMemberModal from './components/ViewMemberModal';
import SyncModal from './components/SyncModal';
import AdminLogin from './components/AdminLogin';
import TutorialModal from './components/TutorialModal';
import OnScreenTour from './components/OnScreenTour';
import { findRelations } from './utils/relationFinder';
import { useLanguage } from './LanguageContext';
import { t } from './i18n';
import { Settings, Volume2, VolumeX, Download } from 'lucide-react';

const nodeTypes = {
  person: PersonNode,
};

const defaultInitialNodes: Node<PersonData>[] = [
  {
    id: 'node-me',
    type: 'person',
    position: { x: 0, y: 0 },
    data: {
      name: 'Me',
      gender: 'Male',
      age: '',
      address: '',
      birthdate: '',
      mainImage: '',
      additionalImages: [],
      bodyDescription: '',
    },
  },
];

const FamilyTreeApp = () => {
  const { language } = useLanguage();
  const [nodes, setNodes] = useState<Node<PersonData>[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [primaryNodeId, setPrimaryNodeId] = useState<string>('node-me');
  const [isLoaded, setIsLoaded] = useState(false);

  const { setCenter, getNodes, fitView } = useReactFlow();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalSourceNode, setModalSourceNode] = useState<string | null>(null);
  const [modalDirection, setModalDirection] = useState<'top' | 'bottom' | 'left' | 'right' | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [viewingNodeId, setViewingNodeId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [isOnScreenTourActive, setIsOnScreenTourActive] = useState<boolean>(() => {
    return localStorage.getItem('chhimpa_tour_completed') !== 'true';
  });
  const [tourCurrentStep, setTourCurrentStep] = useState<number>(0);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://')
      );
    }
    return false;
  });

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredPrompt(null);
    };

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsAppInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener?.('change', handleDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);
  
  // Music State
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Map State
  const [isMapActive, setIsMapActive] = useState(false);

  const hasAttemptedAutoplay = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!hasAttemptedAutoplay.current) {
      hasAttemptedAutoplay.current = true;
      audio.play().catch(() => {
        console.log("Autoplay blocked by browser. User must click first.");
      });
    }

    const handleTimeUpdate = () => {
      // Create a seamless loop: skip the first 5 seconds and last 5 seconds
      const LOOP_START = 5.0;
      const LOOP_END_OFFSET = 5.0;
      
      if (audio.duration && audio.currentTime >= audio.duration - LOOP_END_OFFSET) {
        audio.currentTime = LOOP_START;
      }
    };

    const handleNativePlay = () => setIsMusicPlaying(true);
    const handleNativePause = () => setIsMusicPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handleNativePlay);
    audio.addEventListener('pause', handleNativePause);
    
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handleNativePlay);
      audio.removeEventListener('pause', handleNativePause);
    };
  }, []);

  const toggleMusic = () => {
    if (audioRef.current) {
      if (isMusicPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.currentTime = 0; // Start from 0 on manual play
        audioRef.current.play();
      }
    }
  };

  // Fallback: If browser completely blocked autoplay on load, 
  // try forcing it to play the exact moment they click a language (user interaction).
  useEffect(() => {
    if (language && audioRef.current && !isMusicPlaying) {
      audioRef.current.play().catch(() => {});
    }
  }, [language]);

  // Custom Alert States
  const [primaryConfirmNode, setPrimaryConfirmNode] = useState<string | null>(null);

  // Search state
  const [isSeekModalOpen, setIsSeekModalOpen] = useState(false);
  const [activeSearch, setActiveSearch] = useState<string[]>([]);
  const [foundNodeIds, setFoundNodeIds] = useState<Set<string>>(new Set());
  
  // Load from IndexedDB
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedNodes = await get('tree-nodes');
        const storedEdges = await get('tree-edges');
        const storedPrimary = await get('tree-primary-node');

        if (storedNodes && storedNodes.length > 0) {
          setNodes(storedNodes);
          if (storedEdges) setEdges(storedEdges);
          if (storedPrimary) setPrimaryNodeId(storedPrimary);
        } else {
          setNodes(defaultInitialNodes);
        }
      } catch (err) {
        console.error("Failed to load from IndexedDB", err);
        setNodes(defaultInitialNodes);
      } finally {
        setIsLoaded(true);
        setTimeout(() => fitView({ duration: 500 }), 100);
      }
    };
    loadData();
  }, [fitView]);

  // Save to IndexedDB
  useEffect(() => {
    if (!isLoaded) return;
    set('tree-nodes', nodes).catch(console.error);
    set('tree-edges', edges).catch(console.error);
    set('tree-primary-node', primaryNodeId).catch(console.error);
  }, [nodes, edges, primaryNodeId, isLoaded]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const handleAddRelationClick = useCallback((nodeId: string, _relType: RelationType, direction: 'top' | 'bottom' | 'left' | 'right') => {
    setModalSourceNode(nodeId);
    setModalDirection(direction);
    setEditingNodeId(null);
    setIsModalOpen(true);
  }, []);

  const handleEditNodeClick = useCallback((nodeId: string) => {
    setEditingNodeId(nodeId);
    setModalSourceNode(null);
    setModalDirection(null);
    setIsModalOpen(true);
  }, []);

  const handleViewNodeClick = useCallback((nodeId: string) => {
    setViewingNodeId(nodeId);
  }, []);

  const handleSetPrimaryNodeClick = useCallback((nodeId: string) => {
    setPrimaryConfirmNode(nodeId);
  }, []);

  const confirmPrimaryNode = () => {
    if (primaryConfirmNode) {
      setPrimaryNodeId(primaryConfirmNode);
      // Re-run search relative to new primary
      setActiveSearch(prev => {
        if (prev.length > 0) {
          const foundIds = findRelations(getNodes(), edges, primaryConfirmNode, prev);
          setFoundNodeIds(new Set(foundIds));
        }
        return prev;
      });
    }
    setPrimaryConfirmNode(null);
  };

  const nodesWithCallback = useMemo(() => {
    const isSearching = activeSearch.length > 0;

    // Determine allowed action if on-screen tour is active
    let allowedTourAction: 'click-node' | 'top-plus' | 'bottom-plus' | 'side-plus' | 'view-node' | 'any' = 'any';
    if (isOnScreenTourActive) {
      if (tourCurrentStep === 0) allowedTourAction = 'click-node';
      else if (tourCurrentStep === 1) allowedTourAction = 'top-plus';
      else if (tourCurrentStep === 2) allowedTourAction = 'side-plus';
      else if (tourCurrentStep === 3) allowedTourAction = 'bottom-plus';
      else if (tourCurrentStep === 4) allowedTourAction = 'view-node';
    }

    // Determine the unique node that is the subject of the tour (Me node, or primary fallback)
    const tourTargetNodeId = nodes.some(n => n.id === 'node-me') 
      ? 'node-me' 
      : (primaryNodeId || nodes[0]?.id || 'node-me');

    return nodes.map(node => {
      const isTarget = isSearching && foundNodeIds.has(node.id);
      const isPrimary = node.id === primaryNodeId;
      const isFaded = isSearching && !isTarget && !isPrimary;
      const isThisNodeTheTourTarget = isOnScreenTourActive && (node.id === tourTargetNodeId);

      return {
        ...node,
        data: {
          ...node.data,
          onAddRelation: handleAddRelationClick,
          onEdit: handleEditNodeClick,
          onView: handleViewNodeClick,
          onSetPrimary: handleSetPrimaryNodeClick,
          onNodeClick: (_id: string) => {
            if (isOnScreenTourActive && tourCurrentStep === 0 && isThisNodeTheTourTarget) {
              setTourCurrentStep(1);
            }
          },
          onTourAction: (action: 'click-node' | 'top-plus' | 'bottom-plus' | 'side-plus' | 'view-node') => {
            if (!isOnScreenTourActive || !isThisNodeTheTourTarget) return;
            if (action !== 'view-node') {
              setViewingNodeId(null);
              setIsModalOpen(false);
            }
            if (action === 'click-node' && tourCurrentStep === 0) {
              setTourCurrentStep(1);
            } else if (action === 'top-plus' && tourCurrentStep === 1) {
              setTourCurrentStep(2);
            } else if (action === 'side-plus' && tourCurrentStep === 2) {
              setTourCurrentStep(3);
            } else if (action === 'bottom-plus' && tourCurrentStep === 3) {
              setTourCurrentStep(4);
            } else if (action === 'view-node' && tourCurrentStep === 4) {
              setTourCurrentStep(5);
            }
          },
          allowedTourAction: isOnScreenTourActive 
            ? (isThisNodeTheTourTarget ? allowedTourAction : undefined) 
            : 'any',
          isTourTarget: isThisNodeTheTourTarget,
          isTarget,
          isPrimary,
          isFaded
        },
      };
    });
  }, [nodes, handleAddRelationClick, handleEditNodeClick, handleViewNodeClick, handleSetPrimaryNodeClick, foundNodeIds, activeSearch, primaryNodeId, isOnScreenTourActive, tourCurrentStep]);

  const propagateGotra = (currentNodes: Node<PersonData>[], currentEdges: Edge[], startNodeId: string, gotra: string) => {
    if (!gotra) return currentNodes;
    
    const nodesMap = new Map(currentNodes.map(n => [n.id, n]));
    const newNodes = [...currentNodes];
    
    // BFS to find all agnatic (patrilineal) relatives
    const queue = [startNodeId];
    const visited = new Set<string>();
    const toUpdate = new Set<string>();

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      
      const node = nodesMap.get(currentId);
      if (!node) continue;
      
      toUpdate.add(currentId);
      
      // If the current node is female, her gotra doesn't pass to her children (in patrilineal tradition)
      // but she gets her father's gotra. So we can traverse UP to her father, but NOT DOWN to her children.
      
      // Find Fathers (UP)
      const parentEdges = currentEdges.filter(e => e.target === currentId);
      for (const e of parentEdges) {
        const parent = nodesMap.get(e.source);
        if (parent && parent.data.gender === 'Male' && !visited.has(parent.id)) {
          queue.push(parent.id);
        }
      }
      
      // Find Children (DOWN) - ONLY if current node is Male
      if (node.data.gender === 'Male') {
        const childEdges = currentEdges.filter(e => e.source === currentId);
        for (const e of childEdges) {
          if (!visited.has(e.target)) {
            queue.push(e.target);
          }
        }
      }
    }

    // Update all found nodes
    return newNodes.map(n => {
      if (toUpdate.has(n.id) && n.data.gotra !== gotra) {
        return { ...n, data: { ...n.data, gotra } };
      }
      return n;
    });
  };

  const handleSaveMember = (data: Partial<PersonData>, relationSpec: string) => {
    if (editingNodeId) {
      let updatedNodes = nodes.map(n => {
        if (n.id === editingNodeId) {
          return { ...n, data: { ...n.data, ...data } };
        }
        return n;
      });
      
      if (data.gotra) {
        updatedNodes = propagateGotra(updatedNodes, edges, editingNodeId, data.gotra);
      }
      
      setNodes(updatedNodes);
      setEditingNodeId(null);
    } else if (modalSourceNode && modalDirection) {
      const sourceNode = getNodes().find(n => n.id === modalSourceNode);
      if (!sourceNode) return;

      const newNodeId = `node-${uuidv4()}`;
      
      let newX = sourceNode.position.x;
      let newY = sourceNode.position.y;
      const offset = 280;
      const jitter = Math.floor(Math.random() * 40) - 20;

      if (modalDirection === 'top') {
        newY -= offset;
        newX += jitter;
      } else if (modalDirection === 'bottom') {
        newY += offset;
        newX += jitter;
      } else if (modalDirection === 'left') {
        newX -= offset;
        newY += jitter;
      } else if (modalDirection === 'right') {
        newX += offset;
        newY += jitter;
      }

      const newNode: Node<PersonData> = {
        id: newNodeId,
        type: 'person',
        position: { x: newX, y: newY },
        data: data as PersonData,
      };

      let newEdge: Edge | null = null;
      const edgeStyle = { stroke: '#8b5a2b', strokeWidth: 2 };

      if (modalDirection === 'top' || modalDirection === 'bottom') {
        newEdge = {
          id: `edge-${modalDirection === 'top' ? newNodeId : modalSourceNode}-${modalDirection === 'top' ? modalSourceNode : newNodeId}`,
          source: modalDirection === 'top' ? newNodeId : modalSourceNode,
          target: modalDirection === 'top' ? modalSourceNode : newNodeId,
          sourceHandle: 'bottom',
          targetHandle: 'top',
          type: 'smoothstep',
          data: { relation: relationSpec },
          style: edgeStyle,
        };
      } else if (modalDirection === 'left' || modalDirection === 'right') {
        newEdge = {
          id: `edge-${modalSourceNode}-${newNodeId}`,
          source: modalSourceNode,
          target: newNodeId,
          sourceHandle: modalDirection === 'left' ? 'left' : 'right',
          targetHandle: modalDirection === 'left' ? 'right' : 'left',
          type: 'straight',
          data: { relation: relationSpec },
          style: { ...edgeStyle, strokeDasharray: '5,5' }
        };
      }

      let updatedNodes = [...nodes, newNode];
      let updatedEdges = [...edges];
      
      if (newEdge) {
        updatedEdges.push(newEdge);
      }
      
      // Auto-inherit Gotra from Patrilineal chain if not explicitly provided
      if (!data.gotra) {
        // If we are adding a child to a father, inherit father's gotra
        if (modalDirection === 'bottom' && sourceNode.data.gender === 'Male' && sourceNode.data.gotra) {
          newNode.data.gotra = sourceNode.data.gotra;
        } 
        // If we are adding a father to a child, inherit child's gotra
        else if (modalDirection === 'top' && data.gender === 'Male' && sourceNode.data.gotra) {
          newNode.data.gotra = sourceNode.data.gotra;
        }
      }

      // If this new node has a Gotra (either typed in or inherited), propagate it
      if (newNode.data.gotra) {
        updatedNodes = propagateGotra(updatedNodes, updatedEdges, newNodeId, newNode.data.gotra);
      }

      setNodes(updatedNodes);
      setEdges(updatedEdges);
    }
  };

  // Data Management Helpers
  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const prepareExportData = () => {
    let hasImages = false;
    const zip = new JSZip();
    const imgFolder = zip.folder("images");
    const modifiedNodes = JSON.parse(JSON.stringify(nodes));

    modifiedNodes.forEach((node: any) => {
      if (node.data.mainImage && node.data.mainImage.startsWith('data:image')) {
        hasImages = true;
        const base64Data = node.data.mainImage.split(',')[1];
        const ext = node.data.mainImage.split(';')[0].split('/')[1] || 'jpg';
        const filename = `${node.id}_main.${ext}`;
        imgFolder?.file(filename, base64Data, {base64: true});
        node.data.mainImage = `images/${filename}`;
      }
      
      if (node.data.additionalImages && node.data.additionalImages.length > 0) {
        const newPaths: string[] = [];
        node.data.additionalImages.forEach((imgBase64: string, index: number) => {
          if (imgBase64.startsWith('data:image')) {
            hasImages = true;
            const base64Data = imgBase64.split(',')[1];
            const ext = imgBase64.split(';')[0].split('/')[1] || 'jpg';
            const filename = `${node.id}_additional_${index}.${ext}`;
            imgFolder?.file(filename, base64Data, {base64: true});
            newPaths.push(`images/${filename}`);
          } else {
            newPaths.push(imgBase64);
          }
        });
        node.data.additionalImages = newPaths;
      }
    });

    return { modifiedNodes, hasImages, zip };
  };

  // Data Management
  const handleExportJSON = async () => {
    const { modifiedNodes, hasImages, zip } = prepareExportData();
    const data = { nodes: modifiedNodes, edges, primaryNodeId };
    const content = JSON.stringify(data, null, 2);
    
    if (hasImages) {
      zip.file('chhimpa_samaaj_family_tree.json', content);
      const contentZip = await zip.generateAsync({type:"blob"});
      downloadBlob(contentZip, 'chhimpa_samaaj_export.zip');
    } else {
      const blob = new Blob([content], { type: 'application/json' });
      downloadBlob(blob, 'chhimpa_samaaj_family_tree.json');
    }
  };

  const handleExportCSV = async () => {
    const { modifiedNodes, hasImages, zip } = prepareExportData();
    const headers = ['ID', 'Name', 'Gotra', 'Gender', 'Age', 'Birthdate', 'Deathdate', 'Address', 'Latitude', 'Longitude', 'MainImage'];
    const rows = modifiedNodes.map((n: any) => {
      const d = n.data;
      return [
        n.id,
        `"${(d.name || '').replace(/"/g, '""')}"`,
        `"${(d.gotra || '').replace(/"/g, '""')}"`,
        d.gender || '',
        d.age || '',
        d.birthdate || '',
        d.deathdate || '',
        `"${(d.address || '').replace(/"/g, '""')}"`,
        d.latitude || '',
        d.longitude || '',
        d.mainImage || ''
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    
    if (hasImages) {
      zip.file('chhimpa_samaaj_members.csv', csvContent);
      const contentZip = await zip.generateAsync({type:"blob"});
      downloadBlob(contentZip, 'chhimpa_samaaj_export_csv.zip');
    } else {
      const blob = new Blob([csvContent], { type: 'text/csv' });
      downloadBlob(blob, 'chhimpa_samaaj_members.csv');
    }
  };

  const handleExportXML = async () => {
    const { modifiedNodes, hasImages, zip } = prepareExportData();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<FamilyTree>\n` +
      `  <PrimaryNodeId>${primaryNodeId}</PrimaryNodeId>\n` +
      `  <Nodes>\n` + modifiedNodes.map((n: any) => 
      `    <Node id="${n.id}">\n` +
      `      <Name>${(n.data.name || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</Name>\n` +
      `      <Gotra>${(n.data.gotra || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</Gotra>\n` +
      `      <Gender>${n.data.gender || ''}</Gender>\n` +
      `      <Age>${n.data.age || ''}</Age>\n` +
      `      <MainImage>${n.data.mainImage || ''}</MainImage>\n` +
      `    </Node>`
      ).join('\n') + `\n  </Nodes>\n` +
      `  <Edges>\n` + edges.map(e => 
      `    <Edge id="${e.id}" source="${e.source}" target="${e.target}" label="${e.label || ''}" />`
      ).join('\n') + `\n  </Edges>\n</FamilyTree>`;
    
    if (hasImages) {
      zip.file('chhimpa_samaaj_family_tree.xml', xml);
      const contentZip = await zip.generateAsync({type:"blob"});
      downloadBlob(contentZip, 'chhimpa_samaaj_export_xml.zip');
    } else {
      const blob = new Blob([xml], { type: 'application/xml' });
      downloadBlob(blob, 'chhimpa_samaaj_family_tree.xml');
    }
  };

  const handleImportJSON = async (file: File) => {
    try {
      let data: any = null;
      let zip: JSZip | null = null;
      
      if (file.name.endsWith('.zip')) {
        zip = await JSZip.loadAsync(file);
        const jsonFile = zip.file('chhimpa_samaaj_family_tree.json') || zip.file('chhimpa_samaj_family_tree.json');
        if (jsonFile) {
          const text = await jsonFile.async('string');
          data = JSON.parse(text);
        } else {
          alert("ZIP does not contain chhimpa_samaaj_family_tree.json");
          return;
        }
      } else {
        const text = await file.text();
        data = JSON.parse(text);
      }

      if (data && data.nodes && data.edges) {
        // Rehydrate images from zip if present
        if (zip) {
          for (const node of data.nodes) {
            if (node.data.mainImage && node.data.mainImage.startsWith('images/')) {
              const imgFile = zip.file(node.data.mainImage);
              if (imgFile) {
                const base64 = await imgFile.async('base64');
                const ext = node.data.mainImage.split('.').pop() || 'jpg';
                node.data.mainImage = `data:image/${ext};base64,${base64}`;
              }
            }
            if (node.data.additionalImages) {
              for (let i = 0; i < node.data.additionalImages.length; i++) {
                if (node.data.additionalImages[i].startsWith('images/')) {
                  const imgFile = zip.file(node.data.additionalImages[i]);
                  if (imgFile) {
                    const base64 = await imgFile.async('base64');
                    const ext = node.data.additionalImages[i].split('.').pop() || 'jpg';
                    node.data.additionalImages[i] = `data:image/${ext};base64,${base64}`;
                  }
                }
              }
            }
          }
        }

        setNodes(data.nodes);
        setEdges(data.edges);
        setPrimaryNodeId(data.primaryNodeId || data.nodes[0]?.id || null);
        setIsSettingsOpen(false);
      } else {
        alert("Invalid format: Missing nodes or edges.");
      }
    } catch (e) {
      console.error("Failed to import", e);
      alert("Failed to parse file.");
    }
  };

  const handleApplySeek = (relations: string[]) => {
    setActiveSearch(relations);
    if (relations.length > 0) {
      const foundIds = findRelations(nodes, edges, primaryNodeId, relations);
      setFoundNodeIds(new Set(foundIds));
      
      // Auto-fit to targeted nodes
      if (foundIds.length > 0) {
        const nodesToFit = nodes.filter(n => foundIds.includes(n.id) || n.id === primaryNodeId);
        setTimeout(() => {
          fitView({ nodes: nodesToFit, duration: 800, padding: 0.2 });
        }, 100);
      }
    } else {
      setFoundNodeIds(new Set());
    }
  };

  const handleReset = () => {
    setActiveSearch([]);
    setFoundNodeIds(new Set());
    setPrimaryNodeId('node-me');
    const allNodes = getNodes();
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

    if (allNodes.length > 1) {
      fitView({
        duration: 800,
        padding: isMobile ? 0.35 : 0.2,
        maxZoom: isMobile ? 0.48 : 0.72,
        minZoom: 0.05,
      });
    } else {
      const meNode = allNodes.find(n => n.id === 'node-me') || allNodes[0];
      if (meNode) {
        setCenter(meNode.position.x + 96, meNode.position.y + 120, { 
          zoom: isMobile ? 0.5 : 0.75, 
          duration: 800 
        });
      }
    }
  };

  const handleCenterPrimary = () => {
    const primaryNode = getNodes().find(n => n.id === primaryNodeId);
    if (primaryNode) {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      setCenter(primaryNode.position.x + 96, primaryNode.position.y + 120, { 
        zoom: isMobile ? 0.8 : 1.1, 
        duration: 800 
      });
    }
  };

  const handleStartTour = () => {
    // 1. Reset all views and overlays to normal view first
    setIsMapActive(false);
    setIsSettingsOpen(false);
    setIsSeekModalOpen(false);
    setViewingNodeId(null);
    setIsModalOpen(false);
    setActiveSearch([]);
    setFoundNodeIds(new Set());
    setPrimaryNodeId('node-me');

    // 2. Smoothly center on node-me
    const allNodes = getNodes();
    const meNode = allNodes.find(n => n.id === 'node-me') || allNodes[0];
    if (meNode) {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      setCenter(meNode.position.x + 96, meNode.position.y + 120, { 
        zoom: isMobile ? 1.0 : 1.1, 
        duration: 300 
      });
    }

    // 3. Start tour at step 0
    setTourCurrentStep(0);
    setIsOnScreenTourActive(true);
  };

  const handleInstallApp = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(() => {});
    } else {
      alert(language === 'hi' 
        ? "फ़ोन में ऐप इंस्टॉल करने के लिए:\nब्राउज़र के ऊपर दाईं ओर तीन बिंदुओं (⋮) या शेयर आइकन पर टैप करें और 'Add to Home screen' (होम स्क्रीन पर जोड़ें) या 'Install App' चुनें।" 
        : "To install app on your phone:\nTap browser menu (⋮ or Share) and select 'Add to Home screen' or 'Install App'.");
    }
  };

  const editingData = editingNodeId ? nodes.find(n => n.id === editingNodeId)?.data : null;
  const [isLocked, setIsLocked] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const renderOverlays = () => {
    if (showSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;
    if (!language) return <LanguageSelector />;
    if (!isLoaded) return <div className="absolute inset-0 z-[200] ancient-bg flex items-center justify-center font-bold text-[#8b5a2b] text-xl">{t('loading', language)}</div>;
    return null;
  };

  return (
    <>
      <audio ref={audioRef} src="/chhimpaSamaajVanshavali.mp3" loop autoPlay />
      {renderOverlays()}
      
      <div className="w-full h-full ancient-bg relative overflow-hidden" style={{ display: (showSplash || !language || !isLoaded) ? 'none' : 'block' }}>
      
      {/* Custom Lock Button */}
      {!isMapActive && (
        <button 
          onClick={() => setIsLocked(!isLocked)}
          className="absolute top-4 left-4 z-[40] p-3 text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm shadow-xl border-2 border-[#5c3a18] transition-colors flex items-center gap-2"
          title={isLocked ? t('unlockCanvas', language) : t('lockCanvas', language)}
        >
          {isLocked ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
              <span className="font-bold uppercase tracking-widest text-xs hidden sm:inline">{t('locked', language)}</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
              <span className="font-bold uppercase tracking-widest text-xs hidden sm:inline">{t('unlocked', language)}</span>
            </>
          )}
        </button>
      )}

      {/* PWA Install App Button (Centered between Lock & Menu, only shown when app is NOT installed) */}
      {!isMapActive && !isAppInstalled && (
        <button
          onClick={handleInstallApp}
          className="absolute top-4 left-1/2 -translate-x-1/2 z-[40] px-3.5 py-2.5 text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-sm shadow-xl border-2 border-[#5c3a18] transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 animate-pop-in"
          title={language === 'hi' ? 'ऐप इंस्टॉल करें (Install App)' : 'Install App'}
        >
          <Download size={16} strokeWidth={2.5} />
          <span className="font-bold text-xs uppercase tracking-wider">Install</span>
        </button>
      )}

      {isMapActive ? (
        <MapComponent nodes={nodes} edges={edges} primaryNodeId={primaryNodeId} foundNodeIds={foundNodeIds} />
      ) : (
        <ReactFlow
          nodes={nodesWithCallback}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          connectionMode={ConnectionMode.Loose}
          nodesDraggable={!isLocked}
          minZoom={0.05}
          maxZoom={2.5}
        >
          <Background color="#a0522d" gap={20} size={1.5} />
          <Controls showInteractive={false} className="parchment-card !border !border-[#8b5a2b] overflow-hidden z-20" />
        </ReactFlow>
      )}

      <FindMenu 
        onOpenSeek={() => setIsSeekModalOpen(true)} 
        onReset={handleReset} 
        onMe={handleCenterPrimary}
        onToggleMap={() => setIsMapActive(!isMapActive)}
        isMapActive={isMapActive}
        activeSearchCount={activeSearch.length}
        isTourSeekStep={isOnScreenTourActive && tourCurrentStep === 6}
        onTourAdvance={() => {
          if (isOnScreenTourActive && tourCurrentStep === 6) {
            setTourCurrentStep(7);
          }
        }}
      />

      <SeekModal 
        isOpen={isSeekModalOpen}
        onClose={() => {
          setIsSeekModalOpen(false);
          if (isOnScreenTourActive && tourCurrentStep === 7) {
            setTourCurrentStep(8);
          }
        }}
        onApply={(rels) => {
          handleApplySeek(rels);
          if (isOnScreenTourActive && tourCurrentStep === 7) {
            setTourCurrentStep(8);
          }
        }}
        initialSelected={activeSearch}
      />

      <AddMemberModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveMember}
        direction={modalDirection}
        initialData={editingData}
        existingGotras={Array.from(new Set(nodes.map(n => n.data.gotra).filter(Boolean) as string[]))}
      />

      <ViewMemberModal
        isOpen={viewingNodeId !== null}
        onClose={() => {
          setViewingNodeId(null);
          if (isOnScreenTourActive && tourCurrentStep === 5) {
            setTourCurrentStep(6);
          }
        }}
        person={nodes.find(n => n.id === viewingNodeId)?.data || null}
        onEdit={() => {
          if (viewingNodeId) {
            handleEditNodeClick(viewingNodeId);
          }
        }}
      />

      <ConfirmModal
        isOpen={primaryConfirmNode !== null}
        message={t('setPrimaryPrompt', language, { name: getNodes().find(n => n.id === primaryConfirmNode)?.data.name || '' })}
        onConfirm={confirmPrimaryNode}
        onCancel={() => setPrimaryConfirmNode(null)}
      />

      {/* Music and Settings Buttons Container */}
      <div className="absolute bottom-4 right-4 z-[40] flex flex-col gap-3">
        {/* Music Button */}
        <button 
          onClick={toggleMusic}
          className="p-3 text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-full shadow-xl border-2 border-[#5c3a18] transition-colors flex items-center justify-center animate-pop-in"
          title={isMusicPlaying ? 'Pause Music' : 'Play Music'}
        >
          {isMusicPlaying ? <Volume2 size={24} strokeWidth={2.5} /> : <VolumeX size={24} strokeWidth={2.5} />}
        </button>

        {/* Settings Button */}
        <button 
          data-tour="settings-btn"
          onClick={() => {
            if (isOnScreenTourActive && tourCurrentStep === 8) {
              setTourCurrentStep(9);
            }
            setIsSettingsOpen(true);
          }}
          className="p-3 text-[#fdf5e6] bg-[#8b5a2b] hover:bg-[#6c421b] rounded-full shadow-xl border-2 border-[#5c3a18] transition-colors flex items-center justify-center animate-pop-in"
          title={t('settings', language)}
        >
          <Settings size={24} strokeWidth={2.5} />
        </button>
      </div>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        deferredPrompt={deferredPrompt}
        onClose={() => {
          setIsSettingsOpen(false);
          if (isOnScreenTourActive && tourCurrentStep === 9) {
            setIsOnScreenTourActive(false);
            setTourCurrentStep(0);
            localStorage.setItem('chhimpa_tour_completed', 'true');
          }
        }}
        onExportJSON={handleExportJSON}
        onExportCSV={handleExportCSV}
        onExportXML={handleExportXML}
        onImportJSON={handleImportJSON}
        onOpenTutorial={handleStartTour}
      />

      <OnScreenTour
        isActive={isOnScreenTourActive && !showSplash && !!language}
        currentStep={tourCurrentStep}
        onStepChange={(step) => setTourCurrentStep(step)}
        onFinish={() => {
          setIsOnScreenTourActive(false);
          setIsSettingsOpen(false);
          setViewingNodeId(null);
          setIsSeekModalOpen(false);
          setIsModalOpen(false);
          setTourCurrentStep(0);
          localStorage.setItem('chhimpa_tour_completed', 'true');
        }}
        onSelectNodeMe={() => {
          const allNodes = getNodes();
          const targetNode = allNodes.find(n => n.id === 'node-me') || allNodes.find(n => n.id === primaryNodeId) || allNodes[0];
          if (targetNode) {
            const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
            setCenter(targetNode.position.x + 96, targetNode.position.y + 120, { 
              zoom: isMobile ? 1.0 : 1.1, 
              duration: 300 
            });
          }
        }}
      />

      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
      />

      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        nodes={nodes}
        edges={edges}
        primaryNodeId={primaryNodeId}
      />
    </div>
    </>
  );
};

const App = () => {
  // Check if current route is the admin portal
  const path = window.location.pathname.toLowerCase();
  if (path.includes('chhimpasmaajadminlogin') || path.includes('chhimpaadminlogin')) {
    return <AdminLogin />;
  }

  return (
    <ReactFlowProvider>
      <FamilyTreeApp />
    </ReactFlowProvider>
  );
};

export default App;
