import React, { useCallback, useMemo } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet, 
  Image, 
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const HotSongsList = ({
  tracks = [],
  loading = false,
  error = null,
  onTrackPress,
  onFavoritePress,
  onRefresh,
  refreshing = false,
  showRanking = true,
  maxItems = 10,
  style
}) => {
  // Format duration from seconds to MM:SS
  const formatDuration = useCallback((seconds) => {
    if (!seconds && seconds !== 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }, []);

  // Limit the number of items to display
  const displayedTracks = useMemo(() => {
    return tracks.slice(0, maxItems);
  }, [tracks, maxItems]);

  // Render each track item
  const renderTrackItem = useCallback(({ item, index }) => (
    <TouchableOpacity 
      style={styles.trackItem}
      onPress={() => onTrackPress?.(item)}
      activeOpacity={0.7}
    >
      {showRanking && (
        <View style={styles.rankContainer}>
          <Text 
            style={[
              styles.rankText, 
              index < 3 && styles.topRankText
            ]}
          >
            {index + 1}
          </Text>
        </View>
      )}
      
      <View style={styles.trackArtworkContainer}>
        {item.artwork ? (
          <Image 
            source={{ uri: item.artwork }} 
            style={styles.trackArtwork}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.trackArtwork, styles.artworkPlaceholder]}>
            <Ionicons name="musical-notes" size={24} color="#fff" />
          </View>
        )}
        
        {item.explicit && (
          <View style={styles.explicitBadge}>
            <Text style={styles.explicitText}>E</Text>
          </View>
        )}
      </View>
      
      <View style={styles.trackInfo}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {item.title || 'Unknown Track'}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {item.artist || 'Unknown Artist'}
        </Text>
        <View style={styles.trackMeta}>
          <Text style={styles.trackDuration}>
            {formatDuration(item.duration)}
          </Text>
          <Text style={styles.trackMood}>
            {item.mood} • {item.genre}
          </Text>
        </View>
      </View>
      
      <TouchableOpacity 
        style={styles.favoriteButton}
        onPress={() => onFavoritePress?.(item.id, !item.isFavorite)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons 
          name={item.isFavorite ? 'heart' : 'heart-outline'} 
          size={24} 
          color={item.isFavorite ? '#FF4081' : '#888'}
        />
      </TouchableOpacity>
      
      <Ionicons 
        name="ellipsis-vertical" 
        size={20} 
        color="#666" 
        style={styles.moreOptions}
      />
    </TouchableOpacity>
  ), [formatDuration, onTrackPress, onFavoritePress, showRanking]);

  // Render loading state
  const renderLoading = useCallback(() => (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color="#8a2be2" />
      <Text style={styles.loadingText}>Loading tracks...</Text>
    </View>
  ), []);

  // Render error state
  const renderError = useCallback(() => (
    <View style={styles.centerContainer}>
      <Ionicons name="alert-circle-outline" size={48} color="#FF6B6B" />
      <Text style={styles.errorText}>Failed to load tracks</Text>
      <TouchableOpacity 
        style={styles.retryButton}
        onPress={onRefresh}
      >
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  ), [onRefresh]);

  // Render empty state
  const renderEmpty = useCallback(() => (
    <View style={styles.centerContainer}>
      <Ionicons name="musical-notes-outline" size={48} color="#888" />
      <Text style={styles.emptyText}>No tracks found</Text>
      <Text style={styles.emptySubtext}>Try refreshing or check back later</Text>
    </View>
  ), []);

  // If we have an error, show the error state
  if (error) {
    return renderError();
  }

  // If we're loading and have no tracks, show the loading state
  if (loading && tracks.length === 0) {
    return renderLoading();
  }

  // If we have no tracks, show the empty state
  if (tracks.length === 0) {
    return renderEmpty();
  }

  return (
    <View style={[styles.container, style]}>
      <FlatList
        data={displayedTracks}
        renderItem={renderTrackItem}
        keyExtractor={(item) => item.id}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#8a2be2']}
              tintColor="#8a2be2"
            />
          ) : undefined
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={loading ? <ActivityIndicator style={styles.loadingMore} /> : null}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  listContent: {
    padding: 10,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  rankContainer: {
    width: 30,
    alignItems: 'center',
    marginRight: 10,
  },
  rankText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
  },
  topRankText: {
    color: '#8a2be2',
    fontSize: 18,
  },
  trackArtworkContainer: {
    position: 'relative',
    marginRight: 12,
  },
  trackArtwork: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  artworkPlaceholder: {
    backgroundColor: 'rgba(138, 43, 226, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  explicitBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  explicitText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  trackInfo: {
    flex: 1,
    marginRight: 10,
  },
  trackTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
    fontFamily: 'Inter-SemiBold',
  },
  trackArtist: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 4,
    fontFamily: 'Inter-Regular',
  },
  trackMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackDuration: {
    color: '#8a2be2',
    fontSize: 12,
    marginRight: 8,
    fontFamily: 'Inter-Medium',
  },
  trackMood: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  favoriteButton: {
    padding: 8,
    marginRight: 4,
  },
  moreOptions: {
    padding: 8,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontFamily: 'Inter-Medium',
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
    fontFamily: 'Inter-SemiBold',
  },
  retryButton: {
    marginTop: 15,
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderRadius: 20,
  },
  retryButtonText: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
    fontFamily: 'Inter-SemiBold',
  },
  emptySubtext: {
    color: '#888',
    marginTop: 5,
    textAlign: 'center',
    fontFamily: 'Inter-Regular',
  },
  loadingMore: {
    marginVertical: 20,
  },
});

export default HotSongsList;
