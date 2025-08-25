import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity, 
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import NewsDetailScreen from './NewsDetailScreen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { subscribeToNews } from '../services/realtimeNewsService';
import { RegionCode } from '../types/nexusBytes';

const NewsScreen = () => {
  const [activeTab, setActiveTab] = useState('nexus');
  const [entertainmentNews, setEntertainmentNews] = useState([]);
  const [esportsNews, setEsportsNews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Subscribe to news updates
  useEffect(() => {
    let unsubscribeEntertainment;
    let unsubscribeEsports;

    const setupSubscriptions = async () => {
      try {
        setIsLoading(true);
        
        // Subscribe to entertainment news
        unsubscribeEntertainment = subscribeToNews('asia', 'GLOBAL', (articles) => {
          setEntertainmentNews(prev => {
            // Merge and deduplicate articles
            const existingIds = new Set(prev.map(a => a.url));
            const newArticles = articles.filter(a => !existingIds.has(a.url));
            return [...newArticles, ...prev].slice(0, 50); // Keep only 50 most recent
          });
          setIsLoading(false);
        });

        // Subscribe to esports news
        unsubscribeEsports = subscribeToNews('anime', 'GLOBAL', (articles) => {
          setEsportsNews(prev => {
            const existingIds = new Set(prev.map(a => a.url));
            const newArticles = articles.filter(a => !existingIds.has(a.url));
            return [...newArticles, ...prev].slice(0, 50);
          });
        });
      } catch (err) {
        console.error('Error setting up news subscriptions:', err);
        setError('Failed to load news. Please try again later.');
        setIsLoading(false);
      }
    };

    setupSubscriptions();

    // Cleanup subscriptions on unmount
    return () => {
      if (unsubscribeEntertainment) unsubscribeEntertainment();
      if (unsubscribeEsports) unsubscribeEsports();
    };
  }, []);

  // Handle pull-to-refresh
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    // Force refresh by clearing local state
    setEntertainmentNews([]);
    setEsportsNews([]);
    // The subscriptions will automatically refetch fresh data
    setIsRefreshing(false);
  }, []);



  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const navigation = useNavigation();

  const NewsCard = ({ article, type }) => (
    <TouchableOpacity 
      style={styles.newsCard}
      onPress={() => navigation.navigate('NewsDetail', { article })}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
        style={styles.newsGradient}
      >
        <View style={styles.newsContent}>
          <View style={styles.newsImageContainer}>
            <View style={styles.newsImagePlaceholder}>
              <Ionicons 
                name={type === 'nexus' ? 'star-outline' : 'game-controller-outline'} 
                size={24} 
                color="#8A8A8A" 
              />
            </View>
          </View>
          
          <View style={styles.newsTextContent}>
            <Text style={styles.newsTitle} numberOfLines={2}>
              {article.title}
            </Text>
            <Text style={styles.newsSnippet} numberOfLines={3}>
              {article.snippet}
            </Text>
            <View style={styles.newsMetadata}>
              <Text style={styles.newsSource}>{article.source?.name || 'Unknown Source'}</Text>
              <Text style={styles.newsTimestamp}>{formatDate(article.publishedAt)}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📰 News Hub</Text>
          <TouchableOpacity style={styles.headerButton}>
            <Ionicons name="refresh-outline" size={24} color="#DA1F62" />
          </TouchableOpacity>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'nexus' && styles.activeTab]}
            onPress={() => setActiveTab('nexus')}
          >
            <Text style={[styles.tabText, activeTab === 'nexus' && styles.activeTabText]}>
              Nexus Bytes
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tab, activeTab === 'nebula' && styles.activeTab]}
            onPress={() => setActiveTab('nebula')}
          >
            <Text style={[styles.tabText, activeTab === 'nebula' && styles.activeTabText]}>
              Nebula-Zone
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.newsContainer}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#8a2be2']}
              tintColor="#8a2be2"
            />
          }
        >
          {activeTab === 'nexus' ? (
            entertainmentNews.length > 0 ? (
              entertainmentNews.map((article) => (
                <NewsCard key={article.id} article={article} type="nexus" />
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="newspaper-outline" size={48} color="#8a8a8a" />
                <Text style={styles.emptyStateText}>No entertainment news available</Text>
              </View>
            )
          ) : (
            esportsNews.length > 0 ? (
              esportsNews.map((article) => (
                <NewsCard key={article.id} article={article} type="nebula" />
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="game-controller-outline" size={48} color="#8a8a8a" />
                <Text style={styles.emptyStateText}>No esports news available</Text>
              </View>
            )
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    color: '#fff',
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
  },
  errorText: {
    marginTop: 16,
    color: '#ff4444',
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    marginTop: 16,
    color: '#8a8a8a',
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#8a2be2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  retryButtonText: {
    color: '#fff',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  background: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(218, 31, 98, 0.2)',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  headerButton: {
    padding: 5,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    padding: 4,
  },
  tab: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  activeTab: {
    // Additional styling if needed
  },
  tabGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  tabText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#8A8A8A',
  },
  activeTabText: {
    color: 'white',
  },
  newsContainer: {
    flex: 1,
  },
  newsContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
    marginBottom: 15,
  },
  newsCard: {
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
  },
  newsGradient: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
  },
  newsContent: {
    flexDirection: 'row',
    padding: 15,
  },
  newsImageContainer: {
    marginRight: 15,
  },
  newsImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  newsTextContent: {
    flex: 1,
  },
  newsTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: 'white',
    lineHeight: 22,
    marginBottom: 8,
  },
  newsSnippet: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#CCCCCC',
    lineHeight: 20,
    marginBottom: 10,
  },
  newsMetadata: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  newsSource: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#DA1F62',
  },
  newsTimestamp: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
  },
});

export default NewsScreen;
