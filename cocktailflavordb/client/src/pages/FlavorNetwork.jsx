import React, { useState, useEffect, useRef } from 'react';
import { Network, RefreshCw, ZoomIn, ZoomOut, Search, Activity, Info, ArrowRight } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import NetworkGraph from '../components/network/NetworkGraph';

export function FlavorNetwork({ onBack, onViewCocktail, onViewIngredient, onViewFlavor }) {
  const [activeTab, setActiveTab] = useState('ingredient'); // 'cocktail' | 'ingredient' | 'compound'
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // Center focal entity state
  const [focalNodeId, setFocalNodeId] = useState('i_lime juice'); // prefix + id/name
  const [selectedNode, setSelectedNode] = useState(null); // node hovered/selected for inspector

  // Network loaded state
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);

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
    setSelectedNode(null);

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
    setSuggestions([]);
    if (tab === 'cocktail') {
      setFocalNodeId('c_100003'); // Mojito default
    } else if (tab === 'ingredient') {
      setFocalNodeId('i_lime juice'); // Lime Juice default
    } else if (tab === 'compound') {
      setFocalNodeId('f_223118'); // Limonene default
    }
  };

  // Search Autocomplete query
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      try {
        if (activeTab === 'cocktail') {
          const res = await apiClient.get(`/cocktails/catalog?q=${encodeURIComponent(searchQuery)}&pageSize=5`);
          const list = res.list || res.results || res.payload || [];
          setSuggestions(list.map(item => ({
            id: `c_${item.Cocktail_ID || item.id}`,
            name: item.Cocktail_Title || item.name || item.title
          })));
        } else if (activeTab === 'ingredient') {
          const res = await apiClient.get(`/ingredients/search?q=${encodeURIComponent(searchQuery)}&pageSize=5`);
          const list = res.list || res.results || res.payload || [];
          setSuggestions(list.map(item => ({
            id: `i_${item.Ingredient || item.name}`,
            name: item.Ingredient || item.name
          })));
        } else if (activeTab === 'compound') {
          // Filter matching local list of compounds
          const res = await apiClient.get(`/flavors/search?q=${encodeURIComponent(searchQuery)}`);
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

  // Click on a node in diagram loads its network
  const handleNodeClick = (node) => {
    setFocalNodeId(node.id);
  };

  // Click handler for badges in inspector
  const handleBadgeClick = (type, param) => {
    setFocalNodeId(`${type === 'cocktail' ? 'c_' : type === 'ingredient' ? 'i_' : 'f_'}${param}`);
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

  return (
    <div className="min-h-screen bg-sand dark:bg-zinc-950 transition-colors duration-300 py-12 px-6">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 select-none">
          <div className="text-left">
            <h1 className="text-3xl font-extrabold text-ink dark:text-zinc-100 flex items-center gap-2.5">
              <Network className="text-accent-coral" size={28} />
              Flavor Network
            </h1>
            <p className="text-xs text-ink-muted dark:text-zinc-400 mt-1 max-w-lg leading-relaxed">
              Visualize the connections between cocktails, ingredients & flavor compounds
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
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-2 focus:ring-accent-coral/30 text-xs font-semibold text-ink dark:text-zinc-200"
              />
              <Search className="absolute left-3.5 top-3 text-ink-muted dark:text-zinc-500" size={14} />
            </div>

            {/* Suggestions list dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-[48px] left-0 right-0 z-30 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in">
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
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

        {/* Tab Controls Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 select-none">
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

          {/* Scale controls */}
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

        {/* Core Layout Block */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left / Middle: Graphic Network Canvas */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <GlassCard className="relative p-5 border border-white/50 dark:border-zinc-800/80 bg-white/30 dark:bg-zinc-900/10 shadow-lg min-h-[400px] flex items-center justify-center overflow-hidden">
              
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
          </div>

          {/* Right Side: Network Statistics & Relationship Inspector */}
          <div className="flex flex-col gap-6">
            
            {/* 1. Network Statistics Dashboard */}
            <GlassCard className="p-5 border border-white/50 dark:border-zinc-800/80">
              <h3 className="text-xs font-black uppercase tracking-widest text-accent-coral mb-4 flex items-center gap-2 select-none">
                <Activity size={16} />
                Network Statistics
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center select-none">
                <div className="bg-white/50 dark:bg-zinc-900/40 p-3 rounded-2xl border border-white/40 dark:border-zinc-800/60 shadow-inner flex flex-col justify-center items-center">
                  <span className="text-2xl font-black text-node-cocktail">{stats.cocktails}</span>
                  <p className="text-[8px] text-zinc-500 uppercase tracking-wider font-extrabold mt-0.5">Cocktails</p>
                </div>
                <div className="bg-white/50 dark:bg-zinc-900/40 p-3 rounded-2xl border border-white/40 dark:border-zinc-800/60 shadow-inner flex flex-col justify-center items-center">
                  <span className="text-2xl font-black text-node-ingredient">{stats.ingredients}</span>
                  <p className="text-[8px] text-zinc-500 uppercase tracking-wider font-extrabold mt-0.5">Ingredients</p>
                </div>
                <div className="bg-white/50 dark:bg-zinc-900/40 p-3 rounded-2xl border border-white/40 dark:border-zinc-800/60 shadow-inner flex flex-col justify-center items-center">
                  <span className="text-2xl font-black text-node-compound">{stats.compounds}</span>
                  <p className="text-[8px] text-zinc-500 uppercase tracking-wider font-extrabold mt-0.5">Compounds</p>
                </div>
              </div>
            </GlassCard>

            {/* 2. Relationship Inspector Detail Panel */}
            <GlassCard className="p-5 border border-white/50 dark:border-zinc-800/80 flex-grow flex flex-col min-h-[300px]">
              <h3 className="text-xs font-black uppercase tracking-widest text-accent-coral mb-4 flex items-center gap-2 select-none">
                <Info size={16} />
                Relationship Inspector
              </h3>

              {details ? (
                <div className="flex flex-col gap-4 animate-fade-in flex-grow text-left">
                  
                  {/* Title & Classification */}
                  <div className="select-none">
                    <span className={`text-[8px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full inline-block mb-1.5
                      ${details.type === 'cocktail' ? 'bg-node-cocktail/10 text-node-cocktail' : 
                        details.type === 'ingredient' ? 'bg-node-ingredient/10 text-node-ingredient' : 'bg-node-compound/10 text-node-compound'}
                    `}>
                      {details.type}
                    </span>
                    <h4 className="text-lg font-black text-ink dark:text-zinc-200 leading-tight">
                      {details.name}
                    </h4>
                    
                    {details.type === 'cocktail' && (
                      <p className="text-[9px] text-ink-muted dark:text-zinc-500 font-bold mt-1 uppercase tracking-wider">
                        Category: {details.category} • Ratings: {details.rating} ({details.votes} votes)
                      </p>
                    )}

                    {details.type === 'ingredient' && (
                      <p className="text-[9px] text-ink-muted dark:text-zinc-500 font-bold mt-1 uppercase tracking-wider">
                        Category: {details.category} • Type: Fruit • Origin: Tropical
                      </p>
                    )}

                    {details.type === 'compound' && (
                      <p className="text-[9px] text-ink-muted dark:text-zinc-500 font-bold mt-1 uppercase tracking-wider">
                        Formula: {details.formula} • Molecular weight: {details.weight} g/mol
                      </p>
                    )}
                  </div>

                  {/* Mapped Flavor Compounds (only for ingredients) */}
                  {details.type === 'ingredient' && details.compounds && details.compounds.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-zinc-400 dark:text-zinc-500 block">
                        Flavor Compounds
                      </span>
                      <div className="flex gap-1.5 flex-wrap">
                        {details.compounds.map(comp => (
                          <button
                            key={comp.pubchem_id}
                            onClick={() => handleBadgeClick('compound', comp.pubchem_id)}
                            className="px-2 py-0.5 rounded-lg bg-node-compound/10 hover:bg-node-compound/20 text-node-compound text-[9px] font-black transition-all border border-node-compound/20"
                          >
                            {comp.common_name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Used in Cocktails list (ingredients / compounds) */}
                  {details.cocktails && details.cocktails.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-zinc-400 dark:text-zinc-500 block">
                        Used in Cocktails
                      </span>
                      <ul className="list-disc pl-4 text-[10px] font-bold text-ink-muted dark:text-zinc-400 space-y-0.5">
                        {details.cocktails.map((c, i) => (
                          <li key={i} className="hover:text-accent-coral cursor-pointer" onClick={() => handleBadgeClick('cocktail', c.id || c.Cocktail_ID)}>
                            {c.name || c.Cocktail_Title || c.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Ingredients containing it (only for compounds) */}
                  {details.type === 'compound' && details.ingredients && details.ingredients.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-zinc-400 dark:text-zinc-500 block">
                        Found in Ingredients
                      </span>
                      <div className="flex gap-1.5 flex-wrap">
                        {details.ingredients.map((ing, i) => (
                          <button
                            key={i}
                            onClick={() => handleBadgeClick('ingredient', ing.name)}
                            className="px-2 py-0.5 rounded-lg bg-node-ingredient/10 hover:bg-node-ingredient/20 text-node-ingredient text-[9px] font-black transition-all border border-node-ingredient/20"
                          >
                            {ing.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Connected Entities listing (matching table) */}
                  {details.connections && details.connections.length > 0 && (
                    <div className="border-t border-zinc-200/40 dark:border-zinc-800/80 pt-3 flex flex-col flex-grow">
                      <span className="text-[9px] uppercase tracking-wider font-extrabold text-zinc-400 dark:text-zinc-500 mb-2 block">
                        Connected Entities
                      </span>
                      <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[160px] no-scrollbar pr-1">
                        {details.connections.map((node, i) => (
                          <button
                            key={i}
                            onClick={() => handleBadgeClick(node.type, node.name)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/40 hover:bg-white/80 dark:bg-zinc-900/30 dark:hover:bg-zinc-800/50 text-[10px] font-bold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all border border-zinc-200/5 dark:border-zinc-800/30"
                          >
                            <span className="flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                node.type === 'cocktail' ? 'bg-node-cocktail' : 
                                node.type === 'ingredient' ? 'bg-node-ingredient' : 'bg-node-compound'
                              }`} />
                              {node.name}
                            </span>
                            <span className="text-[9px] font-black uppercase text-accent-coral">{node.relationship}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-grow text-center text-zinc-400 italic text-[10px] select-none py-10">
                  Select a node on the canvas to inspect relationship profiles.
                </div>
              )}
            </GlassCard>

          </div>

        </div>

      </div>
    </div>
  );
}

export default FlavorNetwork;
