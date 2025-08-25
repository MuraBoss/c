import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getStatusBarHeight } from 'react-native-status-bar-height';
import { fetchEsportsFeed, getTrendingMatches, getGameNews, getLiveMatches } from '../services/esports';
import EsportsFeatureWrapper from '../components/EsportsFeatureWrapper';
import OptimizedImage from '../components/OptimizedImage';
import { trackEvent, trackScreenView, trackError } from '../utils/esportsAnalytics';

const EsportsScreen = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState('feed');
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Track screen view when component mounts
  useEffect(() => {
    trackScreenView('EsportsScreen');
    loadData();
  }, []);

  const loadData = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setRefreshing(isRefresh);
    
    try {
      trackEvent('esports_feed_load', { action: isRefresh ? 'refresh' : 'initial' });
      
      // Fetch data based on active tab
      let data = [];
      switch (activeTab) {
        case 'feed':
          data = await fetchEsportsFeed({ forceRefresh: isRefresh });
          break;
        case 'matches':
          data = await getTrendingMatches();
          break;
        case 'news':
          data = await getGameNews();
          break;
        case 'live':
          data = await getLiveMatches();
          break;
      }
      
      setFeed(data);
      setError(null);
    } catch (err) {
      console.error('Error loading esports data:', err);
      setError('Failed to load esports data. Please try again.');
      trackError('esports_load_error', err, { tab: activeTab });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = useCallback(() => {
    loadData(true);
  }, [activeTab]);

  const handleTabPress = (tab) => {
    trackEvent('esports_tab_switch', { from: activeTab, to: tab });
    setActiveTab(tab);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => {
        trackEvent('esports_item_click', { 
          type: item.type, 
          id: item.id 
        });
        // Navigate to detail screen based on item type
        navigation.navigate('EsportsDetail', { item });
      }}
    >
      {item.image && (
        <OptimizedImage 
          source={{ uri: item.image }} 
          style={styles.cardImage}
          resizeMode="cover"
          placeholderColor="#1E1E1E"
        />
      )}
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardSubtitle} numberOfLines={2}>
          {item.description || item.summary}
        </Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardMeta}>
            {new Date(item.timestamp || item.published_at).toLocaleDateString()}
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#666" />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <EsportsFeatureWrapper 
      featureName="esports_feed"
      onError={(err) => {
        console.error('Esports feature error:', err);
        trackError('esports_feature_error', err);
      }}
    >
      <View style={styles.container}>
        {/* Header */}
        <LinearGradient
          colors={['#1A1A2E', '#16213E']}
          style={styles.header}
        >
          <Text style={styles.headerTitle}>Esports Hub</Text>
          <TouchableOpacity 
            style={styles.searchButton}
            onPress={() => {
              trackEvent('esports_search_click');
              navigation.navigate('EsportsSearch');
            }}
          >
            <Ionicons name="search" size={24} color="#FFF" />
          </TouchableOpacity>
        </LinearGradient>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          {[
            { id: 'feed', icon: 'home', label: 'Feed' },
            { id: 'matches', icon: 'trophy', label: 'Matches' },
            { id: 'news', icon: 'newspaper', label: 'News' },
            { id: 'live', icon: 'radio', label: 'Live' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.activeTab,
              ]}
              onPress={() => handleTabPress(tab.id)}
            >
              <Ionicons 
                name={tab.icon} 
                size={20} 
                color={activeTab === tab.id ? '#8A2BE2' : '#888'} 
              />
              <Text 
                style={[
                  styles.tabText,
                  activeTab === tab.id && styles.activeTabText,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Content */}
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="sad-outline" size={48} color="#666" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={handleRefresh}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={feed}
            renderItem={renderItem}
            keyExtractor={(item) => `esports-${item.id || item.url}`}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={['#8A2BE2']}
                tintColor="#8A2BE2"
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No esports content found</Text>
              </View>
            }
          />
        )}
      </View>
    </EsportsFeatureWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  header: {
    paddingTop: getStatusBarHeight() + 10,
    paddingBottom: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  searchButton: {
    padding: 8,
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    backgroundColor: '#1A1A2E',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#8A2BE2',
  },
  tabText: {
    marginLeft: 6,
    color: '#888',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#8A2BE2',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#FFF',
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 10,
  },
  retryButton: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#8A2BE2',
    borderRadius: 20,
  },
  retryButtonText: {
    color: '#FFF',
    fontWeight: '600',
  },
  listContent: {
    padding: 12,
  },
  card: {
    backgroundColor: '#1E1E2E',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 180,
    backgroundColor: '#2A2A3A',
  },
  cardContent: {
    padding: 12,
  },
  cardTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  cardSubtitle: {
    color: '#AAA',
    fontSize: 14,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardMeta: {
    color: '#666',
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default EsportsScreen;
