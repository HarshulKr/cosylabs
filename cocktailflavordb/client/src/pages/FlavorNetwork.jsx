import React, { useState, useEffect, useRef } from 'react';
import { Network, RefreshCw, ZoomIn, ZoomOut, Search, Activity, Info, ArrowRight, ArrowLeft, Globe, HelpCircle } from 'lucide-react';
import { apiClient, getImageUrl } from '../lib/apiClient';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import NetworkGraph from '../components/network/NetworkGraph';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';

const TOP_COCKTAIL_SUGGESTIONS = [
  { id: 'c_100045', name: 'Old Fashioned' },
  { id: 'c_100003', name: 'Mojito' },
  { id: 'c_100010', name: 'Margarita' },
  { id: 'c_100021', name: 'Martini' },
  { id: 'c_100035', name: 'Whiskey Sour' }
];

const TOP_INGREDIENT_SUGGESTIONS = [
  { id: 'i_lime juice', name: 'lime juice' },
  { id: 'i_vodka', name: 'vodka' },
  { id: 'i_lemon juice', name: 'lemon juice' },
  { id: 'i_orange juice', name: 'orange juice' },
  { id: 'i_gin', name: 'gin' }
];

const TOP_COMPOUND_SUGGESTIONS = [
  { id: 'f_223118', name: 'Limonene' },
  { id: 'f_638011', name: 'Citral' },
  { id: 'f_6549', name: 'Linalool' },
  { id: 'f_6314', name: 'Eugenol' },
  { id: 'f_9862', name: 'Alpha-Pinene' }
];

const getCocktailImage = (cocktail) => {
  if (!cocktail) return publicAsset('/logo.png');
  if (cocktail.image) return cocktail.image;
  const imageId = cocktail.image_id || cocktail.Image_ID || cocktail.imageId;
  if (imageId) return getImageUrl(imageId);
  
  const id = cocktail.id || cocktail.Cocktail_ID;
  if (id && id >= 100000 && id < 110000) {
    return getImageUrl(`allrecipes_${id - 100000}`);
  }
  return publicAsset('/logo.png');
};

const getIngredientImage = (ing) => {
  if (!ing) return publicAsset('/ingredient_placeholder.jpg');
  if (ing.image) return ing.image;
  
  const id = Number(ing.id || ing.Ingredient_ID);
  const name = (ing.name || ing.Ingredient || '').toLowerCase().trim();
  if (id === 0 || name === 'lime juice') return 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Lime_Blossom.jpg/220px-Lime_Blossom.jpg';
  if (id === 2 || name === 'lemon juice') return 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/P1030323.JPG/250px-P1030323.JPG';
  if (id === 3 || name === 'orange juice') return 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Orange_juice_1_edit1.jpg/220px-Orange_juice_1_edit1.jpg';
  if (id === 4 || name === 'gin') return 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/DecaturGins.jpg/250px-DecaturGins.jpg';
  
  return publicAsset('/ingredient_placeholder.jpg');
};

export function FlavorNetwork({ onBack, onViewCocktail, onViewIngredient, onViewFlavor }) {
  const [activeTab, setActiveTab] = useSessionState('network_activeTab', 'ingredient'); // 'cocktail' | 'ingredient' | 'compound'
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState(TOP_INGREDIENT_SUGGESTIONS);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // Center focal entity state (prefix + id/name)
  const [focalNodeId, setFocalNodeId] = useSessionState('network_focalNodeId', 'i_lime juice');
  const [selectedNode, setSelectedNode] = useSessionState('network_selectedNode', null); // node currently selected for inspector

  // Network loaded state
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [galleryPage, setGalleryPage] = useState(1);

  const searchRef = useRef(null);

  // Close suggestions click-outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Fetch network data from API
  const fetchNetwork = async (nodeIdString) => {
    setLoading(true);
    setError(null);

    // Parse nodeId string, e.g. "i_lime juice" -> type = "ingredient", param = "lime juice"
    const prefix = nodeIdString.substring(0, 2);
    const param = nodeIdString.substring(2);

    let endpoint = '';
    if (prefix === 'c_') {
      endpoint = `/network/cocktail/${encodeURIComponent(param)}`;
      setActiveTab('cocktail');
    } else if (prefix === 'i_') {
      endpoint = `/network/ingredient/${encodeURIComponent(param)}`;
      setActiveTab('ingredient');
    } else if (prefix === 'f_') {
      endpoint = `/network/flavor/${encodeURIComponent(param)}`;
      setActiveTab('compound');
    }

    try {
      const data = await apiClient.get(endpoint);
      const rawNodes = data?.nodes || [];
      const rawLinks = data?.links || [];
      const rawDetails = data?.details || null;

      setGraphData({ nodes: rawNodes, links: rawLinks });
      setDetails(rawDetails);

      // Select center node by default
      if (rawNodes.length > 0) {
        setSelectedNode(rawNodes[0]);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to fetch network graph connections.');
      setGraphData({ nodes: [], links: [] });
      setDetails(null);
      setSelectedNode(null);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchNetwork(focalNodeId);
  }, [focalNodeId]);

  // Tab switch sets defaults
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
    if (tab === 'cocktail') {
      setFocalNodeId('c_100003'); // Mojito default
      setSuggestions(TOP_COCKTAIL_SUGGESTIONS);
    } else if (tab === 'ingredient') {
      setFocalNodeId('i_lime juice'); // Lime Juice default
      setSuggestions(TOP_INGREDIENT_SUGGESTIONS);
    } else if (tab === 'compound') {
      setFocalNodeId('f_223118'); // Limonene default
      setSuggestions(TOP_COMPOUND_SUGGESTIONS);
    }
  };

  // Search Autocomplete query
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      if (activeTab === 'cocktail') setSuggestions(TOP_COCKTAIL_SUGGESTIONS);
      else if (activeTab === 'ingredient') setSuggestions(TOP_INGREDIENT_SUGGESTIONS);
      else if (activeTab === 'compound') setSuggestions(TOP_COMPOUND_SUGGESTIONS);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        if (activeTab === 'cocktail') {
          const res = await apiClient.get(`/cocktails/catalog?q=${encodeURIComponent(trimmed)}&pageSize=5`);
          const list = res.list || res.results || res.payload || [];
          setSuggestions(list.map(item => ({
            id: `c_${item.Cocktail_ID || item.id}`,
            name: item.Cocktail_Title || item.name || item.title
          })));
        } else if (activeTab === 'ingredient') {
          const res = await apiClient.get(`/ingredients/search?q=${encodeURIComponent(trimmed)}&pageSize=5`);
          const list = res.list || res.results || res.payload || [];
          setSuggestions(list.map(item => ({
            id: `i_${item.Ingredient || item.name}`,
            name: item.Ingredient || item.name
          })));
        } else if (activeTab === 'compound') {
          const res = await apiClient.get(`/flavors/search?q=${encodeURIComponent(trimmed)}`);
          const list = Array.isArray(res) ? res : (res.payload || res.results || res.data || []);
          setSuggestions(list.slice(0, 5).map(item => ({
            id: `f_${item.pubchem_id}`,
            name: item.common_name
          })));
        }
      } catch (err) {
        console.error(err);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, activeTab]);

  // Click on a node in diagram selects it
  const handleNodeClick = (node) => {
    setSelectedNode(node);
  };

  // Double click on a node in diagram refocuses the network around it
  const handleNodeDoubleClick = (node) => {
    setFocalNodeId(node.id);
  };

  // Focus from Inspector button
  const handleFocusSelected = () => {
    if (selectedNode) {
      setFocalNodeId(selectedNode.id);
    }
  };

  const resetView = () => {
    setZoomScale(1);
    fetchNetwork(focalNodeId);
  };

  // Dynamic statistics
  const stats = {
    compounds: graphData.nodes.filter(n => n.type === 'compound').length,
    ingredients: graphData.nodes.filter(n => n.type === 'ingredient').length,
    cocktails: graphData.nodes.filter(n => n.type === 'cocktail').length
  };

  // Reset page when selection changes
  useEffect(() => {
    setGalleryPage(1);
  }, [selectedNode]);

  // Generate connection cards dynamically based on selectedNode
  const getSelectedNodeConnections = () => {
    if (!selectedNode || !graphData.nodes.length) return [];
    
    // Find links connected to selectedNode
    const connectedLinks = graphData.links.filter(l => {
      const sourceId = typeof l.source === 'object' ? l.source.id : l.source;
      const targetId = typeof l.target === 'object' ? l.target.id : l.target;
      return sourceId === selectedNode.id || targetId === selectedNode.id;
    });
    
    return connectedLinks.map(link => {
      const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
      const targetId = typeof link.target === 'object' ? link.target.id : link.target;
      
      const otherId = sourceId === selectedNode.id ? targetId : sourceId;
      const otherNode = graphData.nodes.find(n => n.id === otherId);
      if (!otherNode) return null;
      
      // Determine relationship type
      let relationship = 'Connected';
      if (details && details.connections) {
        if (selectedNode.id === graphData.nodes[0]?.id) {
          const conn = details.connections.find(c => c.name.toLowerCase() === otherNode.name.toLowerCase());
          if (conn) relationship = conn.relationship;
        } else {
          if (otherNode.id === graphData.nodes[0]?.id) {
            const conn = details.connections.find(c => c.name.toLowerCase() === selectedNode.name.toLowerCase());
            if (conn) relationship = conn.relationship;
          }
        }
      }
      
      return {
        id: otherId.substring(2),
        name: otherNode.name,
        type: otherNode.type,
        relationship
      };
    }).filter(Boolean);
  };

  const galleryConnections = getSelectedNodeConnections();
  const CARDS_PER_PAGE = 4;
  const totalGalleryPages = Math.max(1, Math.ceil(galleryConnections.length / CARDS_PER_PAGE));
  const startGalleryIndex = (galleryPage - 1) * CARDS_PER_PAGE;
  const paginatedConnections = galleryConnections.slice(startGalleryIndex, startGalleryIndex + CARDS_PER_PAGE);

  // Scroll preservation
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('network_scroll', window.scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const savedScroll = sessionStorage.getItem('network_scroll');
    if (savedScroll && !loading) {
      const y = parseInt(savedScroll, 10);
      const timer = setTimeout(() => {
        window.scrollTo(0, y);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  return (
    <div className="min-h-screen bg-sand dark:bg-zinc-950 transition-colors duration-300 pt-20 pb-16 px-6">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        
        {/* 1. FLAVOR NETWORK HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between select-none border-b border-zinc-200/20 dark:border-zinc-800/40 pb-4">
          <div className="text-left space-y-1">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-colors mb-3"
            >
              <ArrowLeft size={12} />
              Back
            </button>
            <h1 className="text-3xl md:text-5xl font-extrabold text-ink dark:text-zinc-100 flex items-center gap-2.5">
              <Network className="text-accent-coral" size={32} />
              Flavor Network
            </h1>
            <p className="text-xs text-ink-muted dark:text-zinc-400 max-w-xl leading-relaxed">
              Explore the molecular mapping ecosystem of cocktails, ingredients, and flavor compounds. Clicking a node selects it; double-clicking centers the graph around it.
            </p>
          </div>

          {/* Autocomplete Search input */}
          <div className="relative mt-4 md:mt-0 w-full md:w-80" ref={searchRef}>
            <div className="relative">
              <input
                type="text"
                placeholder={
                  activeTab === 'cocktail' ? 'Search Cocktails...' : 
                  activeTab === 'ingredient' ? 'Search Ingredients...' : 'Search Compounds...'
                }
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setShowSuggestions(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (suggestions.length > 0) {
                      setFocalNodeId(suggestions[0].id);
                      setSearchQuery('');
                      setShowSuggestions(false);
                    }
                  }
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/55 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-2 focus:ring-accent-coral/30 text-xs font-semibold text-ink dark:text-zinc-200"
              />
              <Search className="absolute left-3.5 top-3 text-ink-muted dark:text-zinc-500" size={14} />
            </div>

            {/* Suggestions list dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-[48px] left-0 right-0 z-35 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in">
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setFocalNodeId(item.id);
                      setSearchQuery('');
                      setShowSuggestions(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 2. NETWORK CONTROLS */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 select-none">
          <div className="flex max-w-full overflow-x-auto no-scrollbar bg-white/60 dark:bg-zinc-900/50 p-1.5 rounded-2xl border border-zinc-250/20 shadow-sm gap-1">
            {[
              { id: 'ingredient', label: 'Ingredient Network' },
              { id: 'cocktail', label: 'Cocktail Network' },
              { id: 'compound', label: 'Compound Network' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`px-5 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'bg-accent-coral text-white shadow-md'
                    : 'text-ink-muted dark:text-zinc-400 hover:text-ink dark:hover:text-zinc-200 hover:bg-white/40 dark:hover:bg-zinc-800/30'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Button variant="glass" onClick={resetView} className="px-4 py-2 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <RefreshCw size={12} />
              Reset View
            </Button>
            <Button variant="glass" onClick={() => setZoomScale(Math.min(zoomScale + 0.15, 1.6))} className="p-2">
              <ZoomIn size={14} />
            </Button>
            <Button variant="glass" onClick={() => setZoomScale(Math.max(zoomScale - 0.15, 0.6))} className="p-2">
              <ZoomOut size={14} />
            </Button>
          </div>
        </div>

        {/* 3. NETWORK VISUALIZATION */}
        <GlassCard className="relative p-6 border border-white/50 dark:border-zinc-800/80 bg-white/30 dark:bg-zinc-900/10 shadow-lg min-h-[460px] flex items-center justify-center overflow-hidden rounded-[2.5rem]">
          
          {loading && (
            <div className="absolute inset-0 bg-white/60 dark:bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-2 select-none">
                <RefreshCw className="animate-spin text-accent-coral" size={28} />
                <span className="text-[10px] uppercase tracking-widest text-ink-muted dark:text-zinc-400 font-black">Assembling nodes...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center z-10 px-6">
              <div className="text-center max-w-xs space-y-2 select-none">
                <Info className="text-red-400 mx-auto" size={28} />
                <h4 className="text-sm font-bold text-ink dark:text-zinc-200">Failed to render graph</h4>
                <p className="text-[10px] text-zinc-500 leading-relaxed">{error}</p>
                <Button variant="secondary" onClick={() => fetchNetwork(focalNodeId)} className="text-[10px] py-1 px-4">
                  Retry
                </Button>
              </div>
            </div>
          )}

          {/* Render vector diagram */}
          <div 
            style={{ transform: `scale(${zoomScale})`, transformOrigin: 'center center' }} 
            className="w-full h-full transition-transform duration-300 flex items-center justify-center"
          >
            {!loading && !error && graphData.nodes.length > 0 && (
              <NetworkGraph 
                nodes={graphData.nodes} 
                links={graphData.links} 
                onNodeClick={handleNodeClick}
                onNodeDoubleClick={handleNodeDoubleClick}
                selectedNodeId={selectedNode?.id}
                connections={details?.connections || []}
              />
            )}
          </div>

          {/* Diagram Legend overlays */}
          <div className="absolute bottom-4 left-4 bg-white/80 dark:bg-black/60 backdrop-blur-sm px-4 py-2 rounded-2xl flex gap-4 text-[9px] font-black tracking-wider select-none border border-zinc-200/40 dark:border-zinc-800/80 shadow-sm">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-node-cocktail block" />
              <span className="text-ink-muted dark:text-zinc-300 uppercase">Cocktail</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-node-ingredient block" />
              <span className="text-ink-muted dark:text-zinc-300 uppercase">Ingredient</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-node-compound block" />
              <span className="text-ink-muted dark:text-zinc-300 uppercase">Compound</span>
            </div>
          </div>

        </GlassCard>

        {/* 4. NETWORK STATISTICS */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 rounded-[2rem] bg-white/50 dark:bg-zinc-900/50 shadow-md">
          <h3 className="text-xs font-black uppercase tracking-widest text-accent-coral mb-4 flex items-center gap-2 select-none">
            <Activity size={16} />
            Network Statistics
          </h3>
          <div className="grid grid-cols-3 gap-4 text-center select-none">
            <div className="bg-white/50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-white/40 dark:border-zinc-800/60 shadow-inner flex flex-col justify-center items-center">
              <span className="text-3xl font-black text-node-cocktail">{stats.cocktails}</span>
              <p className="text-[9px] text-zinc-550 dark:text-zinc-400 uppercase tracking-wider font-extrabold mt-0.5">Cocktails</p>
            </div>
            <div className="bg-white/50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-white/40 dark:border-zinc-800/60 shadow-inner flex flex-col justify-center items-center">
              <span className="text-3xl font-black text-node-ingredient">{stats.ingredients}</span>
              <p className="text-[9px] text-zinc-550 dark:text-zinc-400 uppercase tracking-wider font-extrabold mt-0.5">Ingredients</p>
            </div>
            <div className="bg-white/50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-white/40 dark:border-zinc-800/60 shadow-inner flex flex-col justify-center items-center">
              <span className="text-3xl font-black text-node-compound">{stats.compounds}</span>
              <p className="text-[9px] text-zinc-550 dark:text-zinc-400 uppercase tracking-wider font-extrabold mt-0.5">Compounds</p>
            </div>
          </div>
        </GlassCard>

        {/* 5. RELATIONSHIP INSPECTOR */}
        {selectedNode ? (
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-zinc-250/20 dark:border-zinc-800/40 pb-2.5 select-none">
              <div className="flex items-center gap-2">
                <Info size={16} className="text-accent-coral" />
                <span className="text-xs uppercase tracking-widest font-black text-accent-coral">
                  Relationship Inspector
                </span>
              </div>
              <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full
                ${selectedNode.type === 'cocktail' ? 'bg-node-cocktail/10 text-node-cocktail' : 
                  selectedNode.type === 'ingredient' ? 'bg-node-ingredient/10 text-node-ingredient' : 'bg-node-compound/10 text-node-compound'}
              `}>
                {selectedNode.type}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <h4 className="text-xl font-black text-ink dark:text-zinc-200 capitalize">
                  {selectedNode.name}
                </h4>
                
                {/* Basic Information description snippet */}
                <div className="text-xs leading-relaxed text-ink-muted dark:text-zinc-400 font-medium">
                  {selectedNode.type === 'cocktail' && (
                    <p>
                      This cocktail is rated ⭐ {parseFloat(details?.rating || 4.5).toFixed(1)} by users. Explore its recipes and connections in the gallery below.
                    </p>
                  )}
                  {selectedNode.type === 'ingredient' && (
                    <p>
                      A core ingredient belonging to category "{details?.category || 'Ingredient'}". Mapped to flavor compounds and pairing groups.
                    </p>
                  )}
                  {selectedNode.type === 'compound' && (
                    <p>
                      Chemical formula: {details?.formula || 'N/A'} • Molecular Weight: {details?.weight || 'N/A'} g/mol. Represents flavor molecules that create aroma signatures.
                    </p>
                  )}
                </div>
              </div>

              {/* Action Button: Focus Network on this Node */}
              <Button
                variant="secondary"
                onClick={handleFocusSelected}
                className="py-1.5 px-4 text-xs font-bold uppercase tracking-wider whitespace-nowrap"
              >
                Focus Network
              </Button>
            </div>

            {/* Network Statistics for selected node */}
            <div className="pt-3 border-t border-zinc-200/10 dark:border-zinc-800/20 flex gap-4 select-none">
              <div className="bg-zinc-100/50 dark:bg-zinc-900/40 px-4 py-2 rounded-xl border border-zinc-200/10 text-center">
                <span className="text-sm font-extrabold text-ink dark:text-zinc-250">
                  {graphData.links.filter(l => {
                    const sourceId = typeof l.source === 'object' ? l.source.id : l.source;
                    const targetId = typeof l.target === 'object' ? l.target.id : l.target;
                    return sourceId === selectedNode.id || targetId === selectedNode.id;
                  }).length}
                </span>
                <p className="text-[8px] text-zinc-500 uppercase tracking-wider font-extrabold mt-0.5">Connections</p>
              </div>
            </div>
          </GlassCard>
        ) : (
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-center py-12">
            <p className="text-xs text-zinc-450 italic">Select a node in the graph above to inspect its relationship profile.</p>
          </GlassCard>
        )}

        {/* 6. CONNECTED ENTITIES GALLERY */}
        {selectedNode && (
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
            <div className="border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 flex justify-between items-center select-none">
              <div>
                <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
                  Connected Entities Gallery
                </h3>
                <p className="text-[10px] text-zinc-400 mt-0.5">Direct connections for {selectedNode.name}</p>
              </div>
              <span className="text-xs font-semibold text-ink-muted dark:text-zinc-400">
                Total: {galleryConnections.length}
              </span>
            </div>

            {galleryConnections.length === 0 ? (
              <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                No connected entities found
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {paginatedConnections.map((conn, idx) => {
                    const id = conn.id;
                    const name = conn.name;
                    const type = conn.type;
                    const relationship = conn.relationship;
                    
                    // Get correct image
                    let img = publicAsset('/logo.png');
                    if (type === 'cocktail') {
                      img = getCocktailImage({ id });
                    } else if (type === 'ingredient') {
                      img = getIngredientImage({ id, name });
                    } else if (type === 'compound') {
                      img = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${id}/PNG`;
                    }

                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          if (type === 'cocktail') onViewCocktail({ id, name });
                          else if (type === 'ingredient') onViewIngredient(id);
                          else if (type === 'compound') onViewFlavor(id);
                        }}
                        className="flex flex-col p-3 rounded-[1.5rem] bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.015] transition-all duration-300 min-h-[220px] justify-between cursor-pointer group select-none"
                      >
                        <div className="space-y-3">
                          <div className="w-full h-28 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0 flex items-center justify-center p-1">
                            <img
                              src={img}
                              alt={name}
                              className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-500 ${type === 'compound' ? 'dark:invert p-2 object-contain' : ''}`}
                              onError={(e) => {
                                e.target.src = type === 'compound' 
                                  ? publicAsset('/flavor_placeholder.jpg') 
                                  : type === 'ingredient' 
                                    ? publicAsset('/ingredient_placeholder.jpg') 
                                    : publicAsset('/logo.png');
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight capitalize">
                              {name}
                            </h4>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              <span className={`text-[8px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-md
                                ${type === 'cocktail' ? 'bg-node-cocktail/10 text-node-cocktail' : 
                                  type === 'ingredient' ? 'bg-node-ingredient/10 text-node-ingredient' : 'bg-node-compound/10 text-node-compound'}
                              `}>
                                {type}
                              </span>
                              {relationship && (
                                <span className="text-[8px] uppercase tracking-wider font-extrabold text-accent-coral bg-accent-coral/10 px-1.5 py-0.5 rounded-md">
                                  {relationship}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[9px] font-extrabold text-accent-coral mt-3">
                          <span>View Details</span>
                          <ArrowRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Controls - uniform layout */}
                {totalGalleryPages > 1 && (
                  <div className="flex items-center justify-center gap-4 pt-4 border-t border-zinc-200/10 dark:border-zinc-800/20 select-none">
                    <Button
                      variant="glass"
                      disabled={galleryPage === 1}
                      onClick={() => setGalleryPage(galleryPage - 1)}
                      className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                    >
                      Previous
                    </Button>
                    <span className="text-xs font-bold text-ink dark:text-zinc-350">
                      Page {galleryPage}
                    </span>
                    <Button
                      variant="glass"
                      disabled={galleryPage >= totalGalleryPages}
                      onClick={() => setGalleryPage(galleryPage + 1)}
                      className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            )}
          </GlassCard>
        )}

      </div>
    </div>
  );
}

export default FlavorNetwork;
