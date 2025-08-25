import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { formatRelativeTime } from '../services/esports/utils';
import esportsService, { ESportsGames } from '../services/esports';
import SearchBar from '../components/SearchBar';
import FavoriteButton from '../components/FavoriteButton';
import CachedImage from '../components/CachedImage';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;
const CARD_HEIGHT = 200;
const GAME_FILTERS = [
  { id: 'all', name: 'All Games' },
  ...Object.entries(ESportsGames).map(([key, value]) => ({
    id: key.toLowerCase(),
    name: value,
  })),
];

const NebulaZoeScreen = () => {
  const navigation = useNavigation();
  const [feedItems, setFeedItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const scrollY = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef(null);
  const searchBarRef = useRef(null);

  const loadFeed = useCallback(
    async (refresh = false) => {
      try {
        if (refresh) {
          setIsRefreshing(true);
        } else if (page === 1) {
          setIsLoading(true);
        }

        const limit = 10;
        const offset = refresh ? 0 : (page - 1) * limit;
        
        const items = await esportsService.fetchEsportsFeed({
          forceRefresh: refresh,
          game: selectedFilter === 'all' ? null : ESportsGames[selectedFilter.toUpperCase()],
          limit,
        });

        if (refresh) {
          setFeedItems(items);
          setPage(1);
        } else {
          setFeedItems(prev => [...prev, ...items]);
        }

        setHasMore(items.length === limit);
      } catch (error) {
        console.error('Error loading feed:', error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, selectedFilter]
  );

  useEffect(() => {
    loadFeed(true);
  }, [selectedFilter]);

  const handleRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadFeed(true);
  }, [loadFeed]);

  const handleLoadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      setPage(prev => prev + 1);
    }
  }, [isLoading, hasMore]);

  const handleFilterPress = useCallback((filterId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedFilter(filterId);
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ animated: true, offset: 0 });
    }
  }, []);

  const renderFilterChip = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        selectedFilter === item.id && styles.filterChipActive,
      ]}
      onPress={() => handleFilterPress(item.id)}
      activeOpacity={0.7}
    >
      <Text
        style={[
          styles.filterText,
          selectedFilter === item.id && styles.filterTextActive,
        ]}
      >
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderFeedItem = ({ item, index }) => {
    const inputRange = [
      -1,
      0,
      CARD_HEIGHT * index,
      CARD_HEIGHT * (index + 2),
    ];

    const opacity = scrollY.interpolate({
      inputRange,
      outputRange: [1, 1, 1, 0],
    });

    const scale = scrollY.interpolate({
      inputRange,
      outputRange: [1, 1, 1, 0.9],
    });

    return (
      <Animated.View
        style={[
          styles.articleCardContainer,
          {
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.articleCard}
          onPress={() =>
            navigation.navigate('WebViewScreen', { url: item.url, title: item.title })
          }
          activeOpacity={0.9}
        >
          <Image
            source={{ uri: item.image || 'https://via.placeholder.com/400x200' }}
            style={styles.articleImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.articleGradient}
          >
            <View style={styles.articleContent}>
              <Text style={styles.articleTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <View style={styles.articleMeta}>
                <Text style={styles.articleSource} numberOfLines={1}>
                  {item.source}
                </Text>
                <Text style={styles.articleDate}>
                  {formatRelativeTime(item.timestamp)}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
        <View style={styles.favoriteButtonContainer}>
          <FavoriteButton item={item} size={22} />
        </View>
      </Animated.View>
    );
  };

  const renderFooter = () => {
    if (!isLoading || page === 1) return null;
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color="#8a2be2" />
      </View>
    );
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query.trim()) {
      navigation.navigate('SearchResults', { 
        query,
        category: selectedFilter === 'all' ? null : selectedFilter
      });
    }
  };

  // Set up header with search and notification icons
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 15 }}>
          <TouchableOpacity 
            onPress={() => {
              setIsSearching(true);
              // Focus the search input after a small delay to ensure it's rendered
              setTimeout(() => {
                if (searchBarRef.current) {
                  searchBarRef.current.focus();
                }
              }, 100);
            }} 
            style={{ padding: 5, marginRight: 10 }}
          >
            <Ionicons name="search" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => navigation.navigate('NotificationSettings')} 
            style={{ padding: 5 }}
          >
            <Ionicons name="notifications-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Search Bar */}
      {isSearching && (
        <View style={styles.searchBarContainer}>
          <SearchBar
            ref={searchBarRef}
            placeholder="Search matches, teams, and more..."
            onSearch={handleSearch}
            onBlur={() => setIsSearching(false)}
            autoFocus={true}
            initialValue={searchQuery}
            style={styles.searchBar}
          />
        </View>
      )}
      
      {/* Game Filters */}
      <View style={[
        styles.filtersContainer,
        isSearching && styles.filtersContainerHidden
      ]}>
        <FlatList
          data={GAME_FILTERS}
          renderItem={renderFilterChip}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
        />
      </View>
      
      {/* Feed */}
      <FlatList
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ref={flatListRef}
        data={feedItems}
        renderItem={renderFeedItem}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        contentContainerStyle={styles.feedContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#8a2be2"
            colors={['#8a2be2']}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="sad-outline" size={48} color="#666" />
              <Text style={styles.emptyText}>No esports content found</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRefresh}
              >
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  searchBarContainer: {
    padding: 10,
    backgroundColor: '#0f0c29',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
  },
  searchBar: {
    marginBottom: 0,
  },
  filtersContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#0f0c29',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a2e',
    opacity: 1,
    transform: [{ translateY: 0 }],
    maxHeight: 100,
  },
  filtersContainerHidden: {
    opacity: 0,
    maxHeight: 0,
    paddingVertical: 0,
    borderBottomWidth: 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
  },
  headerTitle: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
    fontFamily: 'Inter-Bold',
  },
  searchButton: {
    padding: 8,
  },
  filterContainer: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  filterList: {
    paddingHorizontal: 16,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: '#8a2be2',
    borderColor: 'rgba(255,255,255,0.2)',
  },
  filterText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  filterTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  feedContainer: {
    padding: 16,
    paddingBottom: 80, // Space for bottom navigation
  },
  articleCardContainer: {
    position: 'relative',
    marginBottom: 16,
    width: CARD_WIDTH,
  },
  articleCard: {
    width: '100%',
    height: CARD_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1a1a2e',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  articleImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  articleGradient: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  cardContent: {
    marginTop: 'auto',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sourceText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  gameTag: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.5)',
  },
  gameText: {
    color: '#8a2be2',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardDescription: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.5)',
  },
  retryText: {
    color: '#8a2be2',
    fontWeight: '600',
  },
});

export default NebulaZoeScreen;
