import React, { useState, useEffect, useRef } from 'react';
import { Network, RefreshCw, ZoomIn, ZoomOut, Search, Activity, Info } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import GlassCard from '../ui/GlassCard';
import Tabs from '../ui/Tabs';
import Button from '../ui/Button';
import NetworkGraph from '../network/NetworkGraph';

export function CocktailNetworkPreview({ defaultCocktailId = '100003', onViewFullNetwork }) {
  const [activeTab, setActiveTab] = useState('cocktail');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // Center focal entity state
  const [focalNodeId, setFocalNodeId] = useState(`c_${defaultCocktailId}`); // default cocktail
  const [selectedNode, setSelectedNode] = useState(null);

  // Graph data states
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

  // Fetch graph data
  const fetchGraph = async (nodeIdString) => {
    setLoading(true);
    setError(null);
    setSelectedNode(null);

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
      setActiveTab('flavor');
    }

    try {
      const data = await apiClient.get(endpoint);
      const rawNodes = data?.nodes || [];
      const rawLinks = data?.links || [];
      const rawDetails = data?.details || null;

      setGraphData({ nodes: rawNodes, links: rawLinks });
      setDetails(rawDetails);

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
    fetchGraph(focalNodeId);
  }, [focalNodeId]);

  // Tab switch
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchQuery('');
    setSuggestions([]);
    if (tab === 'cocktail') {
      setFocalNodeId('c_100003');
    } else if (tab === 'ingredient') {
      setFocalNodeId('i_lime juice');
    } else if (tab === 'flavor') {
      setFocalNodeId('f_223118');
    }
  };

  // Autocomplete suggest query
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
        } else if (activeTab === 'flavor') {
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

  // Click on a node updates the focal center node
  const handleNodeClick = (node) => {
    setFocalNodeId(node.id);
  };

  const tabs = [
    { id: 'cocktail', label: 'Cocktails' },
    { id: 'ingredient', label: 'Ingredients' },
    { id: 'flavor', label: 'Flavors' }
  ];

  return (
    <section className="py-12 w-full max-w-6xl mx-auto px-6" id="cocktail-network-preview">
      <div className="flex items-center justify-center gap-2.5 mb-2 select-none">
        <Network className="text-accent-coral" size={26} />
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100">
          Explore Cocktail Network
        </h2>
      </div>
      <p className="text-sm text-ink-muted dark:text-zinc-400 mb-8 leading-relaxed max-w-xl mx-auto text-center select-none">
        Hover and click elements on the graph canvas. Explore connections between recipes, ingredients, and molecular compounds.
      </p>

      <GlassCard className="p-5 md:p-7 border border-white/50 dark:border-zinc-800/80">
        <div className="flex flex-col lg:flex-row gap-6">
          
          {/* Left Block: Network Canvas Panel */}
          <div className="flex-grow flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 select-none">
              <Tabs
                tabs={tabs}
                activeTab={activeTab}
                onChange={handleTabChange}
              />

              {/* Autocomplete Search within network scope */}
              <div className="relative w-full sm:w-64" ref={searchRef}>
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
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/40 dark:bg-zinc-800/30 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-1 focus:ring-accent-coral/30 text-xs font-semibold text-ink dark:text-zinc-200"
                  />
                  <Search className="absolute left-2.5 top-2 text-ink-muted dark:text-zinc-500" size={12} />
                </div>

                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute top-[36px] left-0 right-0 z-30 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in">
                    {suggestions.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setFocalNodeId(item.id);
                          setSearchQuery('');
                          setShowSuggestions(false);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Network Diagram Graphic Container */}
            <div className="relative w-full h-[340px] bg-zinc-950/20 dark:bg-zinc-950/45 rounded-2xl overflow-hidden border border-zinc-200/5 dark:border-zinc-800/40 shadow-inner flex items-center justify-center">
              
              {loading && (
                <div className="absolute inset-0 bg-white/40 dark:bg-zinc-950/50 backdrop-blur-xs flex items-center justify-center z-10">
                  <div className="flex flex-col items-center gap-2 select-none">
                    <RefreshCw className="animate-spin text-accent-coral" size={24} />
                    <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Rendering...</span>
                  </div>
                </div>
              )}

              {error && (
                <div className="absolute inset-0 flex items-center justify-center z-10 px-6">
                  <div className="text-center max-w-xs space-y-2 select-none">
                    <Info className="text-red-400 mx-auto animate-pulse" size={24} />
                    <h4 className="text-xs font-bold text-zinc-300">Simulation Error</h4>
                    <p className="text-[10px] text-zinc-500">{error}</p>
                  </div>
                </div>
              )}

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

              {/* Color legend overlay */}
              <div className="absolute bottom-3 left-3 bg-white/90 dark:bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg flex gap-3 text-[9px] font-bold tracking-wider select-none border border-zinc-200/40 dark:border-zinc-800/80">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-node-cocktail block" />
                  <span className="text-ink dark:text-zinc-300 uppercase">Cocktail</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-node-ingredient block" />
                  <span className="text-ink dark:text-zinc-300 uppercase">Ingredient</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-node-compound block" />
                  <span className="text-ink dark:text-zinc-300 uppercase">Compound</span>
                </div>
              </div>

              {/* Zoom controls */}
              <div className="absolute top-3 right-3 flex gap-1 select-none">
                <Button variant="glass" onClick={() => setZoomScale(Math.min(zoomScale + 0.1, 1.4))} className="p-1 h-7 w-7 flex items-center justify-center">
                  <ZoomIn size={12} />
                </Button>
                <Button variant="glass" onClick={() => setZoomScale(Math.max(zoomScale - 0.1, 0.7))} className="p-1 h-7 w-7 flex items-center justify-center">
                  <ZoomOut size={12} />
                </Button>
              </div>
            </div>
          </div>

          {/* Right Block: Relationship Inspector (No Statistics panel here to keep home page clear!) */}
          <div className="w-full lg:w-[260px] flex flex-col gap-4 shrink-0">
            <div className="p-4 rounded-2xl bg-white/40 dark:bg-zinc-800/20 border border-white/50 dark:border-zinc-800/40 flex-grow flex flex-col min-h-[300px]">
              <h3 className="text-xs font-black uppercase tracking-widest text-accent-coral mb-3 flex items-center gap-1.5 select-none">
                <Info size={14} />
                Relationship Inspector
              </h3>

              {details ? (
                <div className="flex flex-col gap-3 animate-fade-in flex-grow text-left">
                  <div className="select-none">
                    <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full inline-block mb-1
                      ${details.type === 'cocktail' ? 'bg-node-cocktail/10 text-node-cocktail' : 
                        details.type === 'ingredient' ? 'bg-node-ingredient/10 text-node-ingredient' : 'bg-node-compound/10 text-node-compound'}
                    `}>
                      {details.type}
                    </span>
                    <h4 className="text-sm font-black text-ink dark:text-zinc-200 leading-tight">
                      {details.name}
                    </h4>
                  </div>

                  {details.type === 'ingredient' && details.compounds && details.compounds.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-400 block select-none">
                        Compounds Mapped
                      </span>
                      <div className="flex gap-1 flex-wrap">
                        {details.compounds.slice(0, 3).map(comp => (
                          <span key={comp.pubchem_id} className="px-1.5 py-0.5 rounded bg-node-compound/10 text-node-compound text-[8px] font-bold border border-node-compound/15">
                            {comp.common_name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-zinc-200/30 pt-2 flex flex-col flex-grow">
                    <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-400 dark:text-zinc-500 mb-2 block select-none">
                      Connected Entities
                    </span>
                    <div className="flex flex-col gap-1 overflow-y-auto max-h-[140px] no-scrollbar pr-1">
                      {details.connections && details.connections.slice(0, 5).map((node, i) => (
                        <button
                          key={i}
                          onClick={() => setFocalNodeId(`${node.type === 'cocktail' ? 'c_' : node.type === 'ingredient' ? 'i_' : 'f_'}${node.name}`)}
                          className="w-full flex items-center justify-between px-2 py-1 bg-white/30 hover:bg-white/60 dark:bg-zinc-800/10 dark:hover:bg-zinc-800/40 text-[9px] font-bold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all border border-zinc-200/5 truncate rounded-lg"
                        >
                          <span className="flex items-center gap-1">
                            <span className={`w-1 h-1 rounded-full ${
                              node.type === 'cocktail' ? 'bg-node-cocktail' : 
                              node.type === 'ingredient' ? 'bg-node-ingredient' : 'bg-node-compound'
                            }`} />
                            {node.name}
                          </span>
                          <span className="text-[8px] text-accent-coral">{node.relationship}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-250/20 select-none">
                    <Button 
                      variant="primary" 
                      onClick={onViewFullNetwork} 
                      className="w-full py-2 text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 shadow-md hover:scale-[1.01]"
                    >
                      <span>Explore Full Network</span>
                      <Activity size={12} />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-grow text-center text-zinc-400 italic text-[10px] select-none py-6">
                  Select a node on the canvas to inspect relationship profiles.
                </div>
              )}
            </div>
          </div>

        </div>
      </GlassCard>
    </section>
  );
}

export default CocktailNetworkPreview;

