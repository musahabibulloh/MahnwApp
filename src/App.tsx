import React, { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getLatestManga, getPopularManga, searchManga, getMangaDetail, getChapterDetail, getTypedManga, getGenreList, getMangaByGenre } from './api';
import type { MangaItem } from './api';
import { Search, Compass, TrendingUp, Bookmark, Settings, ChevronLeft, ArrowLeft, Image as ImageIcon, ChevronDown, ZoomIn, ZoomOut, Smartphone, Monitor, Clock, Trash2 } from 'lucide-react';

// Titlebar Component
const Titlebar = ({ isMobileMode, toggleMode }: { isMobileMode: boolean, toggleMode: () => void }) => {
  return (
    <div className="titlebar">
      <div className="titlebar-brand">
        <Compass size={18} />
        ManhwApp
      </div>
      <div className="titlebar-controls" style={{ position: 'absolute', right: '138px', top: 0, height: '100%' }}>
        <button className="titlebar-btn" onClick={toggleMode} title={isMobileMode ? "Switch to Desktop Mode" : "Switch to Mobile Mode"}>
          {isMobileMode ? <Monitor size={16} /> : <Smartphone size={16} />}
        </button>
      </div>
    </div>
  );
};

// Manga Card
const MangaCard = ({ manga, onClick }: { manga: MangaItem, onClick: () => void }) => {
  return (
    <div className="manga-card" onClick={onClick}>
      <img src={manga.thumb} alt={manga.title} className="manga-card-image" loading="lazy" />
      <div className="manga-card-overlay">
        {manga.type && <div className="manga-type">{manga.type}</div>}
        <div className="manga-title">{manga.title}</div>
        {manga.chapter && <div className="manga-type" style={{color: 'var(--text-muted)', fontSize: '11px'}}>{manga.chapter}</div>}
      </div>
    </div>
  );
};

export interface HistoryItem {
  manga_endpoint: string;
  title: string;
  thumb: string;
  type?: string;
  chapter_endpoint: string;
  chapter_title: string;
  scroll_y: number;
  updated_at: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedManga, setSelectedManga] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<{name: string, endpoint: string} | null>(null);
  const [zoom, setZoom] = useState(100);
  const [isMobileMode, setIsMobileMode] = useState(false);
  const [page, setPage] = useState(1);

  const [libraryData, setLibraryData] = useState<MangaItem[]>(() => {
    try {
      const stored = localStorage.getItem('manhwapp_library');
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch (e) {
      return [];
    }
  });

  const [historyData, setHistoryData] = useState<HistoryItem[]>(() => {
    try {
      const stored = localStorage.getItem('manhwapp_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch (e) {
      return [];
    }
  });

  const toggleLibrary = (manga: MangaItem) => {
    const exists = libraryData.some(m => m.endpoint === manga.endpoint);
    let updated;
    if (exists) {
      updated = libraryData.filter(m => m.endpoint !== manga.endpoint);
    } else {
      updated = [manga, ...libraryData];
    }
    setLibraryData(updated);
    localStorage.setItem('manhwapp_library', JSON.stringify(updated));
  };

  const toggleMode = () => {
    const newMode = !isMobileMode;
    setIsMobileMode(newMode);
    
    // Auto-adjust zoom when switching modes if currently reading
    if (selectedChapter) {
      setZoom(newMode ? 50 : 100);
    }
    
    // @ts-ignore
    window.electronAPI?.setWindowMode(newMode ? 'mobile' : 'desktop');
  };

  const scrollTimeoutRef = useRef<number | null>(null);
  const mainContentRef = useRef<HTMLDivElement>(null);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!selectedManga || !selectedChapter || !detailData) return;
    
    const scrollY = e.currentTarget.scrollTop;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    
    scrollTimeoutRef.current = window.setTimeout(() => {
      const historyItem: HistoryItem = {
        manga_endpoint: selectedManga,
        title: detailData.title,
        thumb: detailData.thumb,
        type: detailData.type,
        chapter_endpoint: selectedChapter,
        chapter_title: detailData.chapter?.find(c => c.chapter_endpoint === selectedChapter)?.chapter_title || '',
        scroll_y: scrollY,
        updated_at: Date.now()
      };
      
      setHistoryData(prev => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const filtered = safePrev.filter(h => h.manga_endpoint !== selectedManga);
        const newHistory = [historyItem, ...filtered].slice(0, 50); // Keep last 50
        localStorage.setItem('manhwapp_history', JSON.stringify(newHistory));
        return newHistory;
      });
    }, 1000);
  };


  // Reset page when tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchQuery('');
    setSelectedManga(null);
    setSelectedChapter(null);
    setSelectedGenre(null);
    setPage(1);
    setZoom(100);
  };

  const { data: latestData, isLoading: loadingLatest } = useQuery({
    queryKey: ['latestManga', page],
    queryFn: () => getLatestManga(page),
    enabled: (activeTab === 'dashboard' || activeTab === 'latest') && !searchQuery && !selectedManga && !selectedGenre,
  });

  const { data: popularData, isLoading: loadingPopular } = useQuery({
    queryKey: ['popularManga', page],
    queryFn: () => getPopularManga(page),
    enabled: ((activeTab === 'popular' || activeTab === 'dashboard') && !searchQuery && !selectedManga && !selectedGenre) || undefined,
  });

  const { data: typedData, isLoading: loadingTyped } = useQuery({
    queryKey: ['typedManga', activeTab, page],
    queryFn: () => getTypedManga(activeTab as 'manhwa' | 'manhua' | 'japanese', page),
    enabled: ['manhwa', 'manhua', 'japanese'].includes(activeTab) && !searchQuery && !selectedManga && !selectedGenre,
  });

  const { data: genresList, isLoading: loadingGenres } = useQuery({
    queryKey: ['genresList'],
    queryFn: () => getGenreList(),
    enabled: (activeTab === 'genres' || activeTab === 'dashboard') && !selectedGenre,
  });

  const { data: genreData, isLoading: loadingGenreData } = useQuery({
    queryKey: ['genreManga', selectedGenre?.endpoint, page],
    queryFn: () => getMangaByGenre(selectedGenre!.endpoint, page),
    enabled: !!selectedGenre && !searchQuery && !selectedManga,
  });

  const { data: searchResults, isLoading: loadingSearch } = useQuery({
    queryKey: ['searchManga', searchQuery],
    queryFn: () => searchManga(searchQuery),
    enabled: !!searchQuery && !selectedManga,
  });

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ['mangaDetail', selectedManga],
    queryFn: () => getMangaDetail(selectedManga!),
    enabled: !!selectedManga && !selectedChapter,
  });

  const { data: chapterData, isLoading: loadingChapter } = useQuery({
    queryKey: ['chapterDetail', selectedChapter],
    queryFn: () => getChapterDetail(selectedChapter!),
    enabled: !!selectedChapter,
  });

  // Restore scroll position when chapter loads
  useEffect(() => {
    if (selectedChapter && selectedManga && mainContentRef.current) {
      const history = historyData.find(h => h.manga_endpoint === selectedManga && h.chapter_endpoint === selectedChapter);
      if (history && history.scroll_y > 0) {
        // slight delay to allow images to start rendering
        setTimeout(() => {
          if (mainContentRef.current) {
            mainContentRef.current.scrollTo({ top: history.scroll_y, behavior: 'smooth' });
          }
        }, 500);
      }
    }
  }, [selectedChapter, selectedManga, historyData]);

  // Track history immediately when chapter opens
  useEffect(() => {
    if (selectedChapter && selectedManga && detailData) {
      setHistoryData(prev => {
        const safePrev = Array.isArray(prev) ? prev : [];
        // Don't overwrite existing scroll_y if it already exists for THIS exact chapter
        const existingHistory = safePrev.find(h => h.manga_endpoint === selectedManga);
        const isSameChapter = existingHistory?.chapter_endpoint === selectedChapter;
        
        // Only update if it's actually a new entry or a different chapter
        // Or we update it to bubble it up to the top of the history list
        const historyItem: HistoryItem = {
          manga_endpoint: selectedManga,
          title: detailData.title,
          thumb: detailData.thumb,
          type: detailData.type,
          chapter_endpoint: selectedChapter,
          chapter_title: detailData.chapter?.find(c => c.chapter_endpoint === selectedChapter)?.chapter_title || '',
          scroll_y: isSameChapter ? (existingHistory.scroll_y || 0) : 0,
          updated_at: Date.now()
        };
        
        const filtered = safePrev.filter(h => h.manga_endpoint !== selectedManga);
        const newHistory = [historyItem, ...filtered].slice(0, 50);
        localStorage.setItem('manhwapp_history', JSON.stringify(newHistory));
        return newHistory;
      });
    }
  }, [selectedChapter, selectedManga, detailData]);

  const handleMangaClick = (endpoint: string) => {
    setSelectedManga(endpoint);
    window.scrollTo(0, 0);
  };

  const renderContent = () => {
    if (activeTab === 'dashboard' && !searchQuery && !selectedGenre) {
      if (loadingPopular || loadingLatest || loadingGenres) return <div className="loader-container"><div className="spinner"></div></div>;

      const heroManga = popularData?.[0];

      return (
        <div style={{ paddingBottom: '40px' }}>
          
          {/* Hero Banner */}
          {heroManga && (
            <div className="hero-banner" onClick={() => handleMangaClick(heroManga.endpoint)}>
              <div className="hero-bg" style={{ backgroundImage: `url(${heroManga.thumb})` }}></div>
              <div className="hero-content">
                <div className="hero-info">
                  <div className="hero-badge">#1 Trending</div>
                  <div className="hero-title">{heroManga.title}</div>
                  <div className="hero-meta">
                    <span>{heroManga.type || 'Manga'}</span>
                    <span>•</span>
                    <span>{heroManga.chapter || 'Latest Chapter'}</span>
                  </div>
                  <button className="hero-btn">Read Now</button>
                </div>
                <div className="hero-image-container">
                  <img src={heroManga.thumb} alt={heroManga.title} className="hero-image" />
                </div>
              </div>
            </div>
          )}

          {/* Trending Section */}
          <div style={{ marginBottom: '40px' }}>
            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '24px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={22} color="var(--primary)" /> Top Trending
            </h3>
            <div style={{ display: 'flex', gap: '20px', overflowX: 'auto', paddingBottom: '16px', paddingTop: '16px', paddingLeft: '10px' }} className="hide-scrollbar">
              {popularData?.slice(1, 10).map((manga, i) => (
                <div key={i} className="ranked-card" onClick={() => handleMangaClick(manga.endpoint)}>
                  <div className="ranked-number">{i + 2}</div>
                  <MangaCard manga={manga} onClick={() => handleMangaClick(manga.endpoint)} />
                </div>
              ))}
            </div>
          </div>

          {/* Genres Section */}
          <div style={{ marginBottom: '40px' }}>
            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '20px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bookmark size={22} color="var(--primary)" /> Explore Genres
            </h3>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {genresList?.slice(0, 16).map((g, i) => (
                <button
                  key={i}
                  className="genre-pill"
                  onClick={() => { setSelectedGenre({name: g.genre_name, endpoint: g.endpoint}); setPage(1); }}
                >
                  <span style={{ position: 'relative', zIndex: 2 }}>{g.genre_name.replace(/\([0-9.]+\)/g, '').trim()}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Latest Updates Section */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-color)' }}>Latest Updates</h3>
              <span 
                style={{ fontSize: '13px', color: 'var(--primary)', cursor: 'pointer' }}
                onClick={() => handleTabChange('latest')}
              >
                View All
              </span>
            </div>
            <div className="grid-container">
              {latestData?.map((manga, i) => (
                <MangaCard key={i} manga={manga} onClick={() => handleMangaClick(manga.endpoint)} />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'genres' && !selectedGenre) {
      if (loadingGenres) return <div className="loader-container"><div className="spinner"></div></div>;
      
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingBottom: '40px' }}>
          {genresList?.map((g, i) => (
            <button
              key={i}
              onClick={() => { setSelectedGenre({name: g.genre_name, endpoint: g.endpoint}); setPage(1); }}
              style={{
                padding: '8px 16px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '20px',
                color: 'var(--text-color)',
                cursor: 'pointer',
                fontSize: '13px',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--primary)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'}
            >
              {g.genre_name}
            </button>
          ))}
        </div>
      );
    }

    if (loadingLatest || loadingPopular || loadingSearch || loadingTyped || loadingGenreData) {
      return (
        <div className="loader-container">
          <div className="spinner"></div>
        </div>
      );
    }

    let items: MangaItem[] = [];
    if (searchQuery) items = searchResults || [];
    else if (selectedGenre) items = genreData || [];
    else if (activeTab === 'library') items = libraryData || [];
    else if (activeTab === 'history') items = historyData.map(h => ({
      title: h.title,
      thumb: h.thumb,
      endpoint: h.manga_endpoint,
      type: h.type,
      chapter: h.chapter_title || 'Continue Reading'
    })) || [];
    else if (activeTab === 'latest') items = latestData || [];
    else if (activeTab === 'popular') items = popularData || [];
    else items = typedData || [];

    if (activeTab === 'library' && items.length === 0) {
      return (
        <div className="error-container">
          <Bookmark size={48} opacity={0.5} />
          <p>Your library is empty. Explore and save some manga!</p>
        </div>
      );
    }

    if (activeTab === 'history' && items.length === 0) {
      return (
        <div className="error-container">
          <Clock size={48} opacity={0.5} />
          <p>Your history is empty. Start reading some manga!</p>
        </div>
      );
    }

    if (items.length === 0 && searchQuery) {
      return (
        <div className="error-container">
          <Compass size={48} opacity={0.5} />
          <p>No results found for "{searchQuery}"</p>
        </div>
      );
    }

    const renderPagination = () => {
      if (searchQuery || items.length === 0 || activeTab === 'library' || activeTab === 'history') return null;
      
      const startPage = Math.max(1, page - 2);
      const endPage = startPage + 4;
      
      const pageNumbers = [];
      for (let i = startPage; i <= endPage; i++) {
        pageNumbers.push(i);
      }

      return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '32px' }}>
          <button 
            className="read-btn" 
            style={{ padding: '8px 16px', minWidth: 'unset', opacity: page === 1 ? 0.5 : 1, cursor: page === 1 ? 'not-allowed' : 'pointer' }}
            disabled={page === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            Prev
          </button>
          
          {pageNumbers.map(p => (
            <button
              key={p}
              onClick={() => { setPage(p); window.scrollTo(0, 0); }}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                border: 'none',
                background: page === p ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : 'rgba(255, 255, 255, 0.05)',
                color: page === p ? 'white' : 'var(--text-muted)',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {p}
            </button>
          ))}
          
          <button 
            className="read-btn" 
            style={{ padding: '8px 16px', minWidth: 'unset' }}
            onClick={() => { setPage(p => p + 1); window.scrollTo(0, 0); }}
          >
            Next
          </button>
        </div>
      );
    };

    return (
      <div style={{ paddingBottom: '40px' }}>
        <div className="grid-container">
          {items.map((manga, i) => (
            <MangaCard key={i} manga={manga} onClick={() => handleMangaClick(manga.endpoint)} />
          ))}
        </div>
        {renderPagination()}
      </div>
    );
  };

  const renderDetail = () => {
    if (loadingDetail) return <div className="loader-container"><div className="spinner"></div></div>;
    if (!detailData) return <div className="error-container">Failed to load detail</div>;

    return (
      <div className="detail-view">
        <button className="back-btn" onClick={() => setSelectedManga(null)}>
          <ArrowLeft size={18} /> Back to Browse
        </button>
        
        <div className="detail-header">
          <img src={detailData.thumb} alt={detailData.title} className="detail-image" />
          <div className="detail-info">
            <h1 className="detail-title">{detailData.title}</h1>
            <div className="detail-meta">
              <span className="meta-tag status">{detailData.status}</span>
              <span className="meta-tag">{detailData.type}</span>
              <span className="meta-tag">{detailData.author}</span>
            </div>
            <div className="detail-synopsis">
              {detailData.synopsis}
            </div>
            
            <div className="detail-meta" style={{marginBottom: 'auto'}}>
              {detailData.genre_list?.map((g, i) => (
                <span key={i} className="meta-tag" style={{borderColor: 'var(--primary)', color: 'var(--primary)'}}>
                  {g.genre_name}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {historyData.some(h => h.manga_endpoint === selectedManga) ? (
                <button 
                  className="read-btn"
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
                  onClick={() => {
                    const h = historyData.find(h => h.manga_endpoint === selectedManga);
                    if (h) {
                      setSelectedChapter(h.chapter_endpoint);
                      setZoom(isMobileMode ? 50 : 100);
                    }
                  }}
                >
                  <Clock size={18} /> Continue {historyData.find(h => h.manga_endpoint === selectedManga)?.chapter_title?.replace('Chapter ', 'Ch.') || 'Reading'}
                </button>
              ) : (
                detailData.chapter && detailData.chapter.length > 0 && (
                  <button 
                    className="read-btn"
                    onClick={() => {
                      setSelectedChapter(detailData.chapter[0].chapter_endpoint);
                      setZoom(isMobileMode ? 50 : 100);
                    }}
                  >
                    <ImageIcon size={18} /> Read First Chapter
                  </button>
                )
              )}
              
              <button 
                className="read-btn"
                style={{ 
                  background: libraryData.some(m => m.endpoint === selectedManga) ? 'transparent' : 'rgba(255, 255, 255, 0.05)', 
                  border: libraryData.some(m => m.endpoint === selectedManga) ? '1px solid var(--primary)' : '1px solid transparent', 
                  color: libraryData.some(m => m.endpoint === selectedManga) ? 'var(--primary)' : 'var(--text-main)' 
                }}
                onClick={() => toggleLibrary({
                  title: detailData.title,
                  thumb: detailData.thumb,
                  type: detailData.type,
                  endpoint: selectedManga!,
                  chapter: detailData.chapter?.[0]?.chapter_title || ''
                })}
              >
                <Bookmark size={18} fill={libraryData.some(m => m.endpoint === selectedManga) ? 'var(--primary)' : 'none'} /> 
                {libraryData.some(m => m.endpoint === selectedManga) ? 'Saved in Library' : 'Save to Library'}
              </button>
            </div>
          </div>
        </div>

        <div className="chapters-section">
          <h2 className="chapters-title">Chapters ({detailData.chapter?.length || 0})</h2>
          <div className="chapters-list">
            {detailData.chapter?.map((ch, i) => (
              <div 
                key={i} 
                className="chapter-item"
                onClick={() => {
                  setSelectedChapter(ch.chapter_endpoint);
                  setZoom(isMobileMode ? 50 : 100);
                }}
              >
                <span className="chapter-name">{ch.chapter_title}</span>
                <span className="chapter-date">{ch.chapter_date}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderReader = () => {
    if (loadingChapter) return <div className="reader-view"><div className="loader-container"><div className="spinner"></div></div></div>;
    if (!chapterData) return <div className="reader-view"><div className="error-container">Failed to load chapter</div></div>;

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 400));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 25));
    const resetZoom = () => setZoom(isMobileMode ? 50 : 100);

    // Find next and previous chapters
    const currentIndex = detailData?.chapter?.findIndex(c => c.chapter_endpoint === selectedChapter) ?? -1;
    let nextChapter: string | null = null;
    let prevChapter: string | null = null;
    
    // Assuming array is newest (index 0) to oldest (last index)
    // Next chapter in reading order = newer chapter = index - 1
    if (currentIndex !== -1 && detailData?.chapter) {
      if (currentIndex > 0) {
        nextChapter = detailData.chapter[currentIndex - 1].chapter_endpoint;
      }
      if (currentIndex < detailData.chapter.length - 1) {
        prevChapter = detailData.chapter[currentIndex + 1].chapter_endpoint;
      }
    }

    const goToChapter = (endpoint: string | null) => {
      if (endpoint) {
        setSelectedChapter(endpoint);
        setZoom(isMobileMode ? 50 : 100);
      }
    };

    return (
      <div className="reader-view">
        <div className="reader-header">
          <button className="back-btn" style={{marginBottom: 0, flex: 1}} onClick={() => setSelectedChapter(null)}>
            <ChevronLeft size={20} /> Back to Info
          </button>
          
          <div className="reader-title" style={{ flex: 2, textAlign: 'center' }}>
            {chapterData.title}
          </div>
          
          <div className="zoom-controls" style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{zoom}%</span>
            <button className="zoom-btn" onClick={handleZoomOut} title="Zoom Out">
              <ZoomOut size={18} />
            </button>
            <button className="zoom-btn" onClick={resetZoom} title="Reset Zoom" style={{ fontSize: '12px', fontWeight: 600 }}>
              Reset
            </button>
            <button className="zoom-btn" onClick={handleZoomIn} title="Zoom In">
              <ZoomIn size={18} />
            </button>
          </div>
        </div>
        
        <div className="reader-content">
          {chapterData.chapter_image?.map((img, i) => (
            <img 
              key={i} 
              src={img.chapter_image_link} 
              alt={`Page ${img.image_number}`} 
              className="reader-image" 
              style={{ width: `${1000 * (zoom / 100)}px` }}
              loading="lazy" 
            />
          ))}
          
          <div className="chapter-nav-bottom">
            <button 
              className={`nav-btn ${!prevChapter ? 'disabled' : ''}`}
              onClick={() => goToChapter(prevChapter)}
              disabled={!prevChapter}
            >
              <ChevronLeft size={20} /> Prev Chapter
            </button>
            
            <button className="nav-btn secondary" onClick={() => setSelectedChapter(null)}>
              <Compass size={20} /> Chapter List
            </button>
            
            <button 
              className={`nav-btn ${!nextChapter ? 'disabled' : ''}`}
              onClick={() => goToChapter(nextChapter)}
              disabled={!nextChapter}
            >
              Next Chapter <ChevronDown size={20} style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`app-wrapper ${isMobileMode ? 'mobile-mode' : ''}`}>
      <Titlebar isMobileMode={isMobileMode} toggleMode={toggleMode} />
      <div className="app-container">
        
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebar-nav">
            <div 
              className={`nav-item ${activeTab === 'dashboard' && !selectedManga && !searchQuery && !selectedGenre ? 'active' : ''}`}
              onClick={() => handleTabChange('dashboard')}
            >
              <Compass size={20} /> Dashboard
            </div>
            <div 
              className={`nav-item ${activeTab === 'latest' && !selectedManga && !searchQuery && !selectedGenre ? 'active' : ''}`}
              onClick={() => handleTabChange('latest')}
            >
              <TrendingUp size={20} /> Latest Updates
            </div>
            <div 
              className={`nav-item ${activeTab === 'popular' && !selectedManga && !searchQuery && !selectedGenre ? 'active' : ''}`}
              onClick={() => handleTabChange('popular')}
            >
              <TrendingUp size={20} /> Popular Series
            </div>
            
            <div className="nav-heading" style={{ marginTop: '16px', marginBottom: '8px', paddingLeft: '16px', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Categories
            </div>
            <div 
              className={`nav-item ${activeTab === 'manhwa' && !selectedManga && !searchQuery ? 'active' : ''}`}
              onClick={() => handleTabChange('manhwa')}
            >
              <ImageIcon size={20} /> Manhwa (KR)
            </div>
            <div 
              className={`nav-item ${activeTab === 'japanese' && !selectedManga && !searchQuery ? 'active' : ''}`}
              onClick={() => handleTabChange('japanese')}
            >
              <ImageIcon size={20} /> Manga (JP)
            </div>
            <div 
              className={`nav-item ${activeTab === 'manhua' && !selectedManga && !searchQuery ? 'active' : ''}`}
              onClick={() => handleTabChange('manhua')}
            >
              <ImageIcon size={20} /> Manhua (CN)
            </div>

            <div className="nav-heading" style={{ marginTop: '16px', marginBottom: '8px', paddingLeft: '16px', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Personal
            </div>
            <div 
              className={`nav-item ${activeTab === 'library' && !selectedManga && !searchQuery ? 'active' : ''}`}
              onClick={() => handleTabChange('library')}
            >
              <Bookmark size={20} /> Library
            </div>
            <div 
              className={`nav-item ${activeTab === 'history' && !selectedManga && !searchQuery ? 'active' : ''}`}
              onClick={() => handleTabChange('history')}
            >
              <Clock size={20} /> History
            </div>
          </div>
          <div style={{marginTop: 'auto'}} className="sidebar-nav hide-on-mobile">
            <div className="nav-item">
              <Settings size={20} /> Settings
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="main-content" onScroll={handleScroll} ref={mainContentRef}>
          {!selectedManga && !selectedChapter && (
            <div className="content-header">
              <div className="content-title" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {searchQuery ? 'Search Results' : (
                  selectedGenre ? `Genre: ${selectedGenre.name}` :
                  activeTab === 'latest' ? 'Discover' : 
                  activeTab === 'popular' ? 'Trending' : 
                  activeTab === 'library' ? 'My Library' : 
                  activeTab === 'history' ? 'Reading History' : 
                  activeTab === 'genres' ? 'Browse by Genre' : 
                  activeTab === 'manhwa' ? 'Manhwa (Korean)' :
                  activeTab === 'japanese' ? 'Manga (Japanese)' :
                  activeTab === 'manhua' ? 'Manhua (Chinese)' : 'Browse'
                )}
                
                {activeTab === 'history' && historyData.length > 0 && !searchQuery && (
                  <button 
                    onClick={() => {
                      if (window.confirm('Are you sure you want to clear your reading history?')) {
                        setHistoryData([]);
                        localStorage.removeItem('manhwapp_history');
                      }
                    }}
                    style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#ef4444',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Trash2 size={14} /> Clear All
                  </button>
                )}
              </div>
              
              {activeTab !== 'library' && activeTab !== 'history' && (
                <div className="search-bar">
                  <Search size={16} style={{ color: 'var(--text-muted)' }} />
                  <input 
                    type="text" 
                    placeholder="Search manhwa..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          {selectedChapter ? renderReader() : (selectedManga ? renderDetail() : renderContent())}
        </div>
      </div>
    </div>
  );
}
