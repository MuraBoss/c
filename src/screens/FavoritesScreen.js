import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useFavorites } from '../contexts/FavoritesContext';
import { formatRelativeTime } from '../services/esports/utils';
import { logScreenView, trackArticleInteraction } from '../utils/analytics';
import CachedImage from '../components/CachedImage';
import FavoriteButton from '../components/FavoriteButton';

const FavoritesScreen = () => {
  const navigation = useNavigation();
  const { favorites, isLoading, refreshFavorites } = useFavorites();
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Track screen view
  useEffect(() => {
    logScreenView('FavoritesScreen');
  }, []);

  const handleRefresh = useCallback(async () => {
    try {
      setIsRefreshing(true);
      await refreshFavorites();
    } catch (error) {
      console.error('Error refreshing favorites:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshFavorites]);

  const handleArticlePress = useCallback((article) => {
    trackArticleInteraction('view', article);
    navigation.navigate('ArticleDetails', { article });
  }, [navigation]);

  const renderFavoriteItem = ({ item }) => (
    <View style={styles.favoriteItem}>
      <TouchableOpacity 
        style={styles.contentContainer}
        onPress={() => handleArticlePress(item)}
        activeOpacity={0.8}
      >
        <View style={styles.imageContainer}>
          {item.image_url ? (
            <CachedImage
              source={{ uri: item.image_url }}
              style={styles.favoriteImage}
              resizeMode="cover"
              loadingIndicatorColor="#8a2be2"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="document-text-outline" size={32} color="#8a2be2" />
            </View>
          )}
        </View>
        <View style={styles.favoriteContent}>
          <Text style={styles.favoriteTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.favoriteMeta}>
            {item.source && (
              <Text style={styles.sourceText} numberOfLines={1}>
                {item.source}
              </Text>
            )}
            {item.published_at && (
              <Text style={styles.timeText}>
                {formatRelativeTime(item.published_at)}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.favoriteActions}>
        <FavoriteButton 
          item={item} 
          size={24} 
          style={styles.favoriteButton}
          showImage={false}
        />
        <Ionicons name="chevron-forward" size={20} color="#999" style={styles.chevronIcon} />
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="bookmark-outline" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>No saved articles yet</Text>
      <Text style={styles.emptyText}>
        Tap the heart icon on articles to save them here for later.
      </Text>
    </View>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8a2be2" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Articles</Text>
        <View style={styles.headerRight} />
      </View>

      <FlatList
        data={favorites}
        renderItem={renderFavoriteItem}
        keyExtractor={(item) => `favorite-${item.id}`}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#8a2be2']}
            tintColor="#8a2be2"
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 40, // Same as back button for balance
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  favoriteItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
    minHeight: 100,
  },
  contentContainer: {
    flex: 1,
    flexDirection: 'row',
    padding: 12,
  },
  imageContainer: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 12,
  },
  favoriteImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  imagePlaceholder: {
    width: 80,
    height: 60,
    borderRadius: 8,
    marginRight: 16,
    backgroundColor: '#f0e6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  favoriteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#f0f0f0',
  },
  chevronIcon: {
    marginLeft: 8,
  },
  favoriteButton: {
    padding: 8,
  },
  favoriteTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
    color: '#333',
  },
  favoriteMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    color: '#666',
    marginBottom: 4,
  },
  favoriteDate: {
    fontSize: 12,
    color: '#999',
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
    color: '#333',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default FavoritesScreen;
