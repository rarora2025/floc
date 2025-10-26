import React, { useState } from 'react';
import { MagnifyingGlassIcon, PlusIcon, TrashIcon, CheckIcon } from '@radix-ui/react-icons';
import useStore from '@/store/useStore';
import { searchScholarlyArticles } from '@/services/researchService';

const ResearchPanel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const { researchSources, addResearchSource, removeResearchSource, toggleSourceRAG, isSearching, setSearching } = useStore();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isSearching) return;

    setSearching(true);
    try {
      const results = await searchScholarlyArticles(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  };

  const handleAddSource = (result: any) => {
    const source = {
      id: result.paperId || crypto.randomUUID(),
      title: result.title,
      authors: result.authors?.map((a: any) => a.name) || [],
      year: result.year || new Date().getFullYear(),
      abstract: result.abstract || '',
      url: result.url,
      paperId: result.paperId,
      citationCount: result.citationCount,
      addedToRAG: false,
    };
    addResearchSource(source);
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h2 className="font-semibold mb-4">Research</h2>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scholarly articles..."
            className="flex-1 px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-sm"
            disabled={isSearching}
          />
          <button
            type="submit"
            disabled={!query.trim() || isSearching}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          >
            <MagnifyingGlassIcon className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Results & Sources */}
      <div className="flex-1 overflow-y-auto">
        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="p-4 border-b border-border">
            <h3 className="font-medium mb-3 text-sm">Search Results</h3>
            <div className="space-y-3">
              {searchResults.map((result, idx) => (
                <div key={idx} className="p-3 bg-muted rounded-lg text-sm">
                  <h4 className="font-medium mb-1">{result.title}</h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {result.authors?.slice(0, 3).map((a: any) => a.name).join(', ')} ({result.year})
                  </p>
                  {result.abstract && (
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                      {result.abstract}
                    </p>
                  )}
                  <button
                    onClick={() => handleAddSource(result)}
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <PlusIcon className="w-3 h-3" />
                    Add to sources
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved Sources */}
        <div className="p-4">
          <h3 className="font-medium mb-3 text-sm">Saved Sources ({researchSources.length})</h3>

          {researchSources.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sources saved yet.</p>
          ) : (
            <div className="space-y-3">
              {researchSources.map((source) => (
                <div key={source.id} className="p-3 bg-muted rounded-lg text-sm">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-medium flex-1">{source.title}</h4>
                    <button
                      onClick={() => removeResearchSource(source.id)}
                      className="p-1 hover:bg-destructive hover:text-destructive-foreground rounded transition-colors"
                      title="Remove source"
                    >
                      <TrashIcon className="w-3 h-3" />
                    </button>
                  </div>

                  <p className="text-xs text-muted-foreground mb-2">
                    {source.authors.slice(0, 3).join(', ')} ({source.year})
                  </p>

                  {source.abstract && (
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                      {source.abstract}
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => toggleSourceRAG(source.id)}
                      className={`flex items-center gap-1 text-xs ${
                        source.addedToRAG ? 'text-green-600' : 'text-primary'
                      } hover:underline`}
                    >
                      {source.addedToRAG ? (
                        <>
                          <CheckIcon className="w-3 h-3" />
                          Added to knowledge base
                        </>
                      ) : (
                        <>
                          <PlusIcon className="w-3 h-3" />
                          Add to knowledge base
                        </>
                      )}
                    </button>

                    {source.citationCount !== undefined && (
                      <span className="text-xs text-muted-foreground">
                        {source.citationCount} citations
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResearchPanel;
