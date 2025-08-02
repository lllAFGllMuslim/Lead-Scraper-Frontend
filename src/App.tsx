import React, { useState } from 'react';
import { Search, MapPin, Mail, Phone, Building, Download, Loader, Globe, Copy, Check, AlertCircle, Star } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = '/api'; // Proxy configured in vite.config.js

function App() {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!query.trim() || !location.trim()) {
      setError('Please enter both business type and location');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);

    try {
      const response = await axios.post(`${API_BASE_URL}/scrape`, {
        query: query.trim(),
        location: location.trim()
      }, {
        timeout: 6000000000 // 60 seconds timeout
      });

      const data = response.data;
      setResults(data.businesses || []);
      
      // Add to search history
      setSearchHistory(prev => [
        { query, location, count: data.businesses?.length || 0, timestamp: new Date() },
        ...prev.slice(0, 4)
      ]);
      
      if (data.businesses.length === 0) {
        setError('No businesses found. Try a different search term or location.');
      }

    } catch (err) {
      console.error('Search error:', err);
      if (err.code === 'ECONNABORTED') {
        setError('Search timed out. Please try again with a more specific query.');
      } else if (err.response?.status === 429) {
        setError('Too many requests. Please wait a moment before searching again.');
      } else {
        setError(err.response?.data?.error || 'Failed to connect to scraping service');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const exportToCSV = () => {
    if (results.length === 0) return;

    const headers = ['Business Name', 'Address', 'Phone', 'Email', 'Website'];
    const csvContent = [
      headers.join(','),
      ...results.map(business => [
        `"${business.name.replace(/"/g, '""')}"`,
        `"${business.address.replace(/"/g, '""')}"`,
        `"${business.phone.replace(/"/g, '""')}"`,
        `"${business.email.replace(/"/g, '""')}"`,
        `"${business.website || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `businesses_${query.replace(/\s+/g, '_')}_${location.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const exportToJSON = () => {
    if (results.length === 0) return;

    const jsonContent = JSON.stringify({
      searchQuery: query,
      searchLocation: location,
      scrapeDate: new Date().toISOString(),
      totalResults: results.length,
      businesses: results
    }, null, 2);

    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `businesses_${query.replace(/\s+/g, '_')}_${location.replace(/\s+/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const quickSearchSuggestions = [
    { query: 'restaurants', location: 'New York, NY' },
    { query: 'dentists', location: 'Los Angeles, CA' },
    { query: 'auto repair', location: 'Chicago, IL' },
    { query: 'hair salons', location: 'Miami, FL' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse-soft"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse-soft"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse-soft"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        <div className="bg-white/10 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden border border-white/20">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 p-8 text-white text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transform skew-x-12 translate-x-full animate-pulse-soft"></div>
            <h1 className="text-5xl font-bold mb-3 flex items-center justify-center gap-4 relative z-10">
              <Building className="w-12 h-12 animate-pulse" />
              Business Contact Scraper
            </h1>
            <p className="text-blue-100 text-xl font-medium relative z-10">AI-Powered Business Intelligence Tool</p>
          </div>

          {/* Quick suggestions */}
          {!loading && results.length === 0 && (
            <div className="p-6 bg-white/5">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Star className="w-4 h-4" />
                Quick Start Examples:
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {quickSearchSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setQuery(suggestion.query);
                      setLocation(suggestion.location);
                    }}
                    className="bg-white/10 hover:bg-white/20 text-white text-sm p-2 rounded-lg transition-all duration-200 border border-white/20 hover:border-white/40"
                  >
                    {suggestion.query} in {suggestion.location.split(',')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search Form */}
          <form onSubmit={handleSearch} className="p-8 space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-white/90">
                  Business Type / Industry
                </label>
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g., restaurants, dentists, plumbers, cafes"
                    className="w-full pl-12 pr-4 py-4 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white/20 transition-all duration-200"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-white/90">
                  Location
                </label>
                <div className="relative group">
                  <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-purple-500 transition-colors" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., New York, NY or 10001"
                    className="w-full pl-12 pr-4 py-4 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent focus:bg-white/20 transition-all duration-200"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="submit"
                disabled={loading || !query.trim() || !location.trim()}
                className="flex-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white font-bold py-4 px-8 rounded-xl hover:from-blue-600 hover:via-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
              >
                {loading ? (
                  <>
                    <Loader className="w-6 h-6 animate-spin" />
                    <span className="animate-pulse">Scraping businesses...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-6 h-6" />
                    Find Business Contacts
                  </>
                )}
              </button>

              {results.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={exportToCSV}
                    className="bg-green-500 hover:bg-green-600 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <Download className="w-5 h-5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={exportToJSON}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <Download className="w-5 h-5" />
                    JSON
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500/50 backdrop-blur-sm rounded-xl p-4 animate-slide-up">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-300 flex-shrink-0" />
                  <p className="text-red-100">{error}</p>
                </div>
              </div>
            )}
          </form>

          {/* Loading Animation */}
          {loading && (
            <div className="px-8 pb-8">
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-8 text-center">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-white/20 rounded-full"></div>
                    <div className="absolute top-0 left-0 w-16 h-16 border-4 border-blue-500 rounded-full animate-spin border-t-transparent"></div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-white font-semibold">Searching for businesses...</p>
                    <p className="text-white/70 text-sm">This may take 30-60 seconds</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          {results.length > 0 && (
            <div className="px-8 pb-8 animate-fade-in">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                  <Building className="w-8 h-8 text-blue-400" />
                  Found {results.length} businesses
                </h2>
                <div className="flex items-center gap-2">
                  <span className="bg-blue-500/20 text-blue-300 px-4 py-2 rounded-full text-sm font-medium border border-blue-500/30">
                    {query} • {location}
                  </span>
                </div>
              </div>

              <div className="grid gap-6">
                {results.map((business, index) => (
                  <div 
                    key={index} 
                    className="bg-white/10 backdrop-blur-md rounded-xl p-6 hover:bg-white/15 transition-all duration-300 border border-white/20 hover:border-white/40 transform hover:scale-[1.02] animate-slide-up"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
                      <div className="space-y-4 flex-1">
                        <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                          <Building className="w-6 h-6 text-blue-400" />
                          {business.name}
                        </h3>
                        
                        {business.address && (
                          <div className="flex items-start gap-3 text-gray-200">
                            <MapPin className="w-5 h-5 mt-0.5 text-purple-400 flex-shrink-0" />
                            <span className="leading-relaxed">{business.address}</span>
                          </div>
                        )}

                        <div className="grid sm:grid-cols-2 gap-4">
                          {business.phone && (
                            <div className="flex items-center gap-3 bg-white/5 rounded-lg p-3 border border-white/10">
                              <Phone className="w-5 h-5 text-green-400" />
                              <span className="text-white font-medium flex-1">{business.phone}</span>
                              <button
                                onClick={() => copyToClipboard(business.phone, `phone-${index}`)}
                                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                                title="Copy phone number"
                              >
                                {copiedIndex === `phone-${index}` ? (
                                  <Check className="w-4 h-4 text-green-400" />
                                ) : (
                                  <Copy className="w-4 h-4 text-gray-400 hover:text-white" />
                                )}
                              </button>
                            </div>
                          )}

                          {business.email && (
                            <div className="flex items-center gap-3 bg-white/5 rounded-lg p-3 border border-white/10">
                              <Mail className="w-5 h-5 text-blue-400" />
                              <span className="text-white font-medium flex-1 truncate">{business.email}</span>
                              <button
                                onClick={() => copyToClipboard(business.email, `email-${index}`)}
                                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                                title="Copy email"
                              >
                                {copiedIndex === `email-${index}` ? (
                                  <Check className="w-4 h-4 text-green-400" />
                                ) : (
                                  <Copy className="w-4 h-4 text-gray-400 hover:text-white" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {business.website && (
                          <div className="flex items-center gap-3 bg-white/5 rounded-lg p-3 border border-white/10">
                            <Globe className="w-5 h-5 text-purple-400" />
                            <a 
                              href={business.website} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-300 hover:text-blue-100 hover:underline transition-colors flex-1 truncate"
                            >
                              {business.website.replace(/^https?:\/\//, '')}
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-3 xl:min-w-[200px]">
                        {business.source && (
                          <span className="bg-gray-500/30 text-gray-200 px-3 py-1 rounded-full text-xs font-medium self-start border border-gray-400/30">
                            Source: {business.source}
                          </span>
                        )}
                        
                        <div className="flex flex-wrap gap-2">
                          {business.email && (
                            <a
                              href={`mailto:${business.email}?subject=Inquiry about ${business.name}`}
                              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 text-sm font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                            >
                              <Mail className="w-4 h-4" />
                              Email
                            </a>
                          )}
                          
                          {business.phone && (
                            <a
                              href={`tel:${business.phone}`}
                              className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 text-sm font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                            >
                              <Phone className="w-4 h-4" />
                              Call
                            </a>
                          )}
                          
                          {business.website && (
                            <a
                              href={business.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 text-sm font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                            >
                              <Globe className="w-4 h-4" />
                              Visit
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search History */}
          {searchHistory.length > 0 && !loading && (
            <div className="px-8 pb-8">
              <h3 className="text-xl font-bold text-white mb-4">Recent Searches</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchHistory.map((search, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setQuery(search.query);
                      setLocation(search.location);
                    }}
                    className="bg-white/5 hover:bg-white/10 border border-white/20 rounded-lg p-3 text-left transition-all duration-200"
                  >
                    <div className="text-white font-medium text-sm">{search.query}</div>
                    <div className="text-gray-300 text-xs">{search.location}</div>
                    <div className="text-gray-400 text-xs mt-1">{search.count} results</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="mt-8 bg-white/5 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
          <div className="grid md:grid-cols-2 gap-6 text-white/80">
            <div>
              <h3 className="font-bold text-white mb-2">How it works:</h3>
              <ul className="space-y-1 text-sm">
                <li>• Searches Google Maps and Yellow Pages</li>
                <li>• Extracts contact information from business websites</li>
                <li>• Finds emails, phone numbers, and addresses</li>
                <li>• Exports results to CSV or JSON format</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-white mb-2">Best practices:</h3>
              <ul className="space-y-1 text-sm">
                <li>• Use specific business types for better results</li>
                <li>• Include city and state in location</li>
                <li>• Allow 30-60 seconds for comprehensive scraping</li>
                <li>• Respect rate limits and use responsibly</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;