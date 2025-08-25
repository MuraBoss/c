import { useState, useEffect, useCallback } from 'react';
import { collection, query, where, orderBy, limit, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { NexusBytesItem, NexusBytesSource } from '../types/nexusBytes';

// Mock data sources - replace with actual API endpoints and RSS feeds
const DEFAULT_SOURCES: NexusBytesSource[] = [
  {
    id: 'newsapi-asia',
    name: 'NewsAPI (Asia Entertainment)',
    url: 'https://newsapi.org/v2/everything',
    type: 'api',
    category: 'Asia',
    active: true,
  },
  {
    id: 'soompi-rss',
    name: 'Soompi',
    url: 'https://www.soompi.com/feed',
    type: 'rss',
    category: 'Asia',
    active: true,
  },
  {
    id: 'anime-news-network',
    name: 'Anime News Network',
    url: 'https://www.animenewsnetwork.com/encyclopedia/rss.xml',
    type: 'rss',
    category: 'Anime',
    active: true,
  },
];

// API key for NewsAPI - should be stored in environment variables
const NEWS_API_KEY = process.env.NEWS_API_KEY;

const useNexusBytesFeed = () => {
  const [articles, setArticles] = useState<NexusBytesItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [sources, setSources] = useState<NexusBytesSource[]>(DEFAULT_SOURCES);

  // Fetch articles from Firestore
  const fetchArticles = useCallback(async (loadMore: boolean = false) => {
    try {
      if (!loadMore) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const articlesRef = collection(db, 'nexusBytesFeed');
      let q = query(
        articlesRef,
        orderBy('timestamp', 'desc'),
        limit(20)
      );

      if (loadMore && lastVisible) {
        q = query(q, where('timestamp', '<', lastVisible));
      }

      const querySnapshot = await getDocs(q);
      const newArticles: NexusBytesItem[] = [];
      
      querySnapshot.forEach((doc) => {
        newArticles.push({ id: doc.id, ...doc.data() } as NexusBytesItem);
      });

      setArticles(prev => loadMore ? [...prev, ...newArticles] : newArticles);
      setHasMore(newArticles.length === 20);
      
      if (newArticles.length > 0) {
        setLastVisible(querySnapshot.docs[querySnapshot.docs.length - 1]);
      }
    } catch (err) {
      console.error('Error fetching articles:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lastVisible]);

  // Fetch articles from external sources and save to Firestore
  const fetchFromSources = useCallback(async () => {
    try {
      // Check when we last fetched to avoid hitting rate limits
      const lastFetch = localStorage.getItem('lastNexusBytesFetch');
      if (lastFetch && (Date.now() - parseInt(lastFetch)) < 15 * 60 * 1000) {
        return; // Skip if we've fetched recently
      }

      const activeSources = sources.filter(source => source.active);
      
      for (const source of activeSources) {
        try {
          if (source.type === 'api' && source.url.includes('newsapi.org')) {
            await fetchFromNewsAPI(source);
          } else if (source.type === 'rss') {
            await fetchFromRSS(source);
          }
        } catch (err) {
          console.error(`Error fetching from ${source.name}:`, err);
        }
      }

      localStorage.setItem('lastNexusBytesFetch', Date.now().toString());
    } catch (err) {
      console.error('Error in fetchFromSources:', err);
    }
  }, [sources]);

  // Fetch from NewsAPI
  const fetchFromNewsAPI = async (source: NexusBytesSource) => {
    if (!NEWS_API_KEY) {
      console.warn('NewsAPI key not configured');
      return;
    }

    // Build query based on category
    let query = '';
    if (source.category === 'Asia') {
      query = '(kpop OR jpop OR cpop OR "korean drama" OR "japanese drama" OR "chinese drama" OR "korean movie" OR "japanese movie" OR "chinese movie")';
    } else if (source.category === 'Anime') {
      query = '(anime OR manga OR "anime news")';
    } else if (source.category === 'Western') {
      query = '(marvel OR "dc comics" OR "superhero movie" OR "comic book movie")';
    }

    const response = await fetch(
      `${source.url}?q=${encodeURIComponent(query)}&apiKey=${NEWS_API_KEY}&pageSize=20&sortBy=publishedAt`
    );
    
    if (!response.ok) {
      throw new Error(`NewsAPI error: ${response.status}`);
    }

    const data = await response.json();
    
    // Transform and save articles
    const articles = data.articles.map((article: any) => ({
      title: article.title,
      description: article.description || '',
      image: article.urlToImage || '',
      source: article.source?.name || 'Unknown',
      url: article.url,
      timestamp: article.publishedAt || new Date().toISOString(),
      category: source.category as any,
      author: article.author,
      content: article.content,
    }));

    await saveArticles(articles);
  };

  // Fetch from RSS feed
  const fetchFromRSS = async (source: NexusBytesSource) => {
    // In a real app, you would use an RSS parser library
    // This is a simplified example
    const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`);
    
    if (!response.ok) {
      throw new Error(`RSS fetch error: ${response.status}`);
    }

    const data = await response.json();
    
    const articles = data.items.map((item: any) => ({
      title: item.title,
      description: item.description || '',
      image: item.enclosure?.link || item.thumbnail || '',
      source: source.name,
      url: item.link,
      timestamp: item.pubDate || new Date().toISOString(),
      category: source.category as any,
      author: item.author,
      content: item.content,
    }));

    await saveArticles(articles);
  };

  // Save articles to Firestore
  const saveArticles = async (articles: Partial<NexusBytesItem>[]) => {
    const batch: Promise<any>[] = [];
    const articlesRef = collection(db, 'nexusBytesFeed');

    for (const article of articles) {
      // Check if article already exists by URL
      const q = query(articlesRef, where('url', '==', article.url));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // Add new article
        batch.push(
          addDoc(articlesRef, {
            ...article,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }

    await Promise.all(batch);
  };

  // Load more articles
  const loadMore = useCallback(() => {
    if (!loading && !refreshing && hasMore) {
      fetchArticles(true);
    }
  }, [fetchArticles, hasMore, loading, refreshing]);

  // Refresh articles
  const refresh = useCallback(() => {
    setRefreshing(true);
    setLastVisible(null);
    fetchArticles(false);
    fetchFromSources();
  }, [fetchArticles, fetchFromSources]);

  // Initial load
  useEffect(() => {
    fetchArticles();
    fetchFromSources();
  }, [fetchArticles, fetchFromSources]);

  return {
    articles,
    loading,
    error,
    refreshing,
    hasMore,
    loadMore,
    refresh,
    sources,
  };
};

export default useNexusBytesFeed;
