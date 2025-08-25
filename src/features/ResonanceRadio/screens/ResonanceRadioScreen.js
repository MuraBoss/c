import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  TouchableOpacity, 
  Dimensions, 
  ActivityIndicator, 
  RefreshControl,
  Animated,
  FlatList,
  SafeAreaView,
  Image,
  StatusBar,
  Platform,
  Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

// Components
import MusicPlayer from '../components/MusicPlayer';
import MiniPlayer from '../components/MiniPlayer';
import HotSongsList from '../components/HotSongsList';
import FolderCreationModal from '../components/FolderCreationModal';

// Hooks
import { useMusicLibrary } from '../hooks/useMusicLibrary';
import { useAudioPlayer } from '../../../contexts/AudioPlayerContext';
import { useAuth } from '../../../contexts/AuthContext';

// Constants
const { width } = Dimensions.get('window');
const SPACING = 15;

// Mood data with colors and icons
const MOODS = [
  { id: 'happy', name: 'Happy', emoji: '😊', color: '#FFD700' },
  { id: 'energetic', name: 'Energetic', emoji: '⚡', color: '#FF6B6B' },
  { id: 'chill', name: 'Chill', emoji: '🌿', color: '#4CAF50' },
  { id: 'focused', name: 'Focused', emoji: '🎯', color: '#2196F3' },
  { id: 'relaxed', name: 'Relaxed', emoji: '🌊', color: '#00BCD4' },
  { id: 'romantic', name: 'Romantic', emoji: '💖', color: '#E91E63' },
  { id: 'adventurous', name: 'Adventurous', emoji: '🌄', color: '#FF9800' },
  { id: 'nostalgic', name: 'Nostalgic', emoji: '🕰️', color: '#9C27B0' },
];

const ResonanceRadioScreen = () => {
  const navigation = useNavigation();
  const { currentUser } = useAuth();
  
  // State for UI
  const [activeTab, setActiveTab] = useState('trending');
  const [selectedMood, setSelectedMood] = useState(null);
  const [isFolderModalVisible, setIsFolderModalVisible] = useState(false);
  const [editingFolder, setEditingFolder] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isMiniPlayerExpanded, setMiniPlayerExpanded] = useState(false);
  
  // Refs
  const scrollViewRef = useRef();
  const scrollX = useRef(new Animated.Value(0)).current;
  
  // Hooks
  const {
    tracks,
    loading,
    error,
    refreshLibrary,
    filterBySection,
    filterByMood,
    searchTracks,
    recordPlay,
    toggleFavorite,
    createFolder,
    folders,
    getFolderTracks,
    deleteFolder,
    SECTIONS
  } = useMusicLibrary();
  
  const {
    currentTrack,
    isPlaying,
    isLoading: isPlayerLoading,
    position,
    duration,
    playTrack,
    pauseTrack,
    resumeTrack,
    seekTo,
    playNext,
    playPrevious,
    queue,
    addToQueue,
    clearQueue
  } = useAudioPlayer();
  
  // Filtered tracks based on active tab and selected mood
  const filteredTracks = useMemo(() => {
    if (selectedMood) {
      return filterByMood(selectedMood);
    }
    
    if (isSearching) {
      return searchResults;
    }
    
    return filterBySection(
      activeTab === 'trending' ? SECTIONS.TRENDING :
      activeTab === 'recent' ? SECTIONS.RECENT :
      SECTIONS.RECOMMENDED
    );
  }, [tracks, activeTab, selectedMood, isSearching, searchResults]);
  
  // Handle track press
  const handleTrackPress = useCallback((track) => {
    // Record the play
    recordPlay(track.id);
    
    // Play the track
    playTrack(track);
    
    // Add to queue if not already there
    if (!queue.some(t => t.id === track.id)) {
      addToQueue(track);
    }
  }, [playTrack, recordPlay, queue, addToQueue]);
  
  // Handle favorite toggle
  const handleFavoritePress = useCallback((trackId, isFavorite) => {
    toggleFavorite(trackId);
    
    // Show feedback
    Alert.alert(
      isFavorite ? 'Added to Favorites' : 'Removed from Favorites',
      isFavorite 
        ? 'This track has been added to your favorites.'
        : 'This track has been removed from your favorites.'
    );
  }, [toggleFavorite]);
  
  // Handle mood selection
  const handleMoodSelect = useCallback((moodId) => {
    setSelectedMood(prevMood => prevMood === moodId ? null : moodId);
    setIsSearching(false);
    setSearchQuery('');
    
    // Scroll to top when changing mood
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({ y: 0, animated: true });
    }
  }, [scrollViewRef]);
  
  // Handle search
  const handleSearch = useCallback(async (query) => {
    setSearchQuery(query);
    
    if (query.trim() === '') {
      setIsSearching(false);
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    
    try {
      const results = await searchTracks(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Failed to search for tracks. Please try again.');
      setSearchResults([]);
    }
  }, [searchTracks]);
  
  // Handle refresh
  const handleRefresh = useCallback(async () => {
    await refreshLibrary(selectedMood);
  }, [refreshLibrary, selectedMood]);
  
  // Handle folder creation
  const handleCreateFolder = useCallback((folderData) => {
    createFolder(folderData);
    setIsFolderModalVisible(false);
    setEditingFolder(null);
    
    Alert.alert(
      'Folder Created',
      `Your folder "${folderData.name}" has been created.`
    );
  }, [createFolder]);
  
  // Handle folder edit
  const handleEditFolder = useCallback((folder) => {
    setEditingFolder(folder);
    setIsFolderModalVisible(true);
  }, []);
  
  // Handle folder delete
  const handleDeleteFolder = useCallback((folderId) => {
    Alert.alert(
      'Delete Folder',
      'Are you sure you want to delete this folder? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            deleteFolder(folderId);
            Alert.alert('Folder Deleted', 'The folder has been deleted.');
          }
        },
      ]
    );
  }, [deleteFolder]);
  
  // Render mood item
  const renderMoodItem = useCallback(({ item }) => {
    const isSelected = selectedMood === item.id;
    const scale = scrollX.interpolate({
      inputRange: [
        (item.id - 2) * 100,
        (item.id - 1) * 100,
        item.id * 100,
      ],
      outputRange: [0.9, 1.1, 0.9],
      extrapolate: 'clamp',
    });
    
    return (
      <TouchableOpacity
        onPress={() => handleMoodSelect(item.id)}
        style={[
          styles.moodItem,
          { 
            backgroundColor: isSelected ? `${item.color}33` : 'rgba(255, 255, 255, 0.1)',
            borderColor: isSelected ? item.color : 'transparent',
          }
        ]}
        activeOpacity={0.7}
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <Text style={[styles.moodEmoji, { color: item.color }]}>
            {item.emoji}
          </Text>
        </Animated.View>
        <Text style={[styles.moodText, { color: isSelected ? '#fff' : '#aaa' }]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  }, [selectedMood, scrollX, handleMoodSelect]);
  
  // Render folder item
  const renderFolderItem = useCallback(({ item }) => (
    <TouchableOpacity 
      style={styles.folderItem}
      onPress={() => {
        // Navigate to folder screen
        navigation.navigate('FolderScreen', { 
          folderId: item.id,
          folderName: item.name 
        });
      }}
      onLongPress={() => handleEditFolder(item)}
    >
      <View style={[styles.folderIcon, { backgroundColor: '#8a2be233' }]}>
        <Ionicons name="folder" size={24} color="#8a2be2" />
      </View>
      <View style={styles.folderInfo}>
        <Text style={styles.folderName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.folderTrackCount}>
          {item.trackIds?.length || 0} tracks
        </Text>
      </View>
    </TouchableOpacity>
  ), [navigation, handleEditFolder]);
  
  // Format duration from seconds to MM:SS
  const formatDuration = useCallback((seconds) => {
    if (!seconds && seconds !== 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }, []);
  
  // Handle play/pause
  const handlePlayPause = useCallback(() => {
    if (!currentTrack) return;
    
    if (isPlaying) {
      pauseTrack();
    } else {
      if (position === duration) {
        // Restart if at the end
        seekTo(0);
      }
      resumeTrack();
    }
  }, [currentTrack, isPlaying, pauseTrack, position, duration, resumeTrack, seekTo]);
  
  // Handle next track
  const handleNext = useCallback(() => {
    playNext();
  }, [playNext]);
  
  // Handle previous track
  const handlePrevious = useCallback(() => {
    playPrevious();
  }, [playPrevious]);
  
  // Handle seek
  const handleSeek = useCallback((value) => {
    seekTo(value);
  }, [seekTo]);
  
  // Handle favorite from player
  const handleFavoriteFromPlayer = useCallback(() => {
    if (currentTrack) {
      handleFavoritePress(currentTrack.id, !currentTrack.isFavorite);
    }
  }, [currentTrack, handleFavoritePress]);
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Resonance Radio</Text>
            <Text style={styles.subtitle}>
              {selectedMood 
                ? `Mood: ${MOODS.find(m => m.id === selectedMood)?.name || 'Custom'}`
                : isSearching
                ? `Search: ${searchQuery}`
                : 'Discover music that matches your vibe'}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.searchButton}
            onPress={() => {
              // Implement search functionality
              Alert.alert('Search', 'Search functionality will be implemented here');
            }}
          >
            <Ionicons name="search" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={loading && !isSearching}
              onRefresh={handleRefresh}
              colors={['#8a2be2']}
              tintColor="#8a2be2"
            />
          }
        >
          {/* Mood Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How are you feeling?</Text>
            <Animated.FlatList
              horizontal
              data={MOODS}
              renderItem={renderMoodItem}
              keyExtractor={item => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moodList}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                { useNativeDriver: true }
              )}
              scrollEventThrottle={16}
            />
          </View>
          
          {/* Tabs */}
          {!selectedMood && !isSearching && (
            <View style={styles.tabContainer}>
              {['trending', 'recent', 'recommended'].map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.tab,
                    activeTab === tab && styles.activeTab
                  ]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text 
                    style={[
                      styles.tabText,
                      activeTab === tab && styles.activeTabText
                    ]}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          {/* Folders Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Folders</Text>
              <TouchableOpacity 
                style={styles.addButton}
                onPress={() => {
                  setEditingFolder(null);
                  setIsFolderModalVisible(true);
                }}
              >
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            
            {folders.length > 0 ? (
              <FlatList
                horizontal
                data={folders}
                renderItem={renderFolderItem}
                keyExtractor={item => item.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.foldersList}
              />
            ) : (
              <View style={styles.emptyFolders}>
                <Ionicons name="folder-open-outline" size={40} color="#555" />
                <Text style={styles.emptyFoldersText}>
                  No folders yet. Create one to organize your music.
                </Text>
              </View>
            )}
          </View>
          
          {/* Tracks List */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {selectedMood 
                ? `${MOODS.find(m => m.id === selectedMood)?.name || 'Mood'} Tracks`
                : isSearching
                ? 'Search Results'
                : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Tracks`}
            </Text>
            
            {loading && !isSearching ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#8a2be2" />
                <Text style={styles.loadingText}>Loading tracks...</Text>
              </View>
            ) : error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={40} color="#FF6B6B" />
                <Text style={styles.errorText}>
                  Failed to load tracks. Please try again.
                </Text>
                <TouchableOpacity 
                  style={styles.retryButton}
                  onPress={handleRefresh}
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : filteredTracks.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="musical-notes-outline" size={40} color="#888" />
                <Text style={styles.emptyText}>
                  {isSearching 
                    ? 'No tracks found. Try a different search term.'
                    : 'No tracks available. Pull to refresh.'}
                </Text>
              </View>
            ) : (
              <HotSongsList
                tracks={filteredTracks}
                onTrackPress={handleTrackPress}
                onFavoritePress={handleFavoritePress}
                onRefresh={handleRefresh}
                refreshing={loading && !isSearching}
                showRanking={!selectedMood && !isSearching}
              />
            )}
          </View>
          
          {/* Bottom padding for player */}
          <View style={{ height: 100 }} />
        </ScrollView>
        
        {/* Music Player */}
        {currentTrack && (
          <>
            {isMiniPlayerExpanded ? (
              <MusicPlayer
                track={currentTrack}
                isPlaying={isPlaying}
                isLoading={isPlayerLoading}
                position={position}
                duration={duration}
                onPlayPause={handlePlayPause}
                onNext={handleNext}
                onPrevious={handlePrevious}
                onSeek={handleSeek}
                onFavorite={handleFavoriteFromPlayer}
                isFavorite={currentTrack?.isFavorite || false}
                onMinimize={() => setMiniPlayerExpanded(false)}
              />
            ) : (
              <MiniPlayer
                track={currentTrack}
                isPlaying={isPlaying}
                isLoading={isPlayerLoading}
                onExpand={() => setMiniPlayerExpanded(true)}
                onPausePlay={handlePlayPause}
                onNext={handleNext}
                onPrevious={handlePrevious}
                onFavorite={handleFavoriteFromPlayer}
                isFavorite={currentTrack?.isFavorite || false}
              />
            )}
          </>
        )}
        
        {/* Folder Creation/Edit Modal */}
        <FolderCreationModal
          isVisible={isFolderModalVisible}
          onClose={() => {
            setIsFolderModalVisible(false);
            setEditingFolder(null);
          }}
          onCreateFolder={handleCreateFolder}
          folder={editingFolder}
          title={editingFolder ? 'Edit Folder' : 'New Folder'}
          submitButtonText={editingFolder ? 'Save Changes' : 'Create Folder'}
          theme="dark"
          youtubeUser={currentUser}
        />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  background: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING,
    paddingBottom: SPACING / 2,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'Inter-Bold',
  },
  subtitle: {
    fontSize: 14,
    color: '#aaa',
    marginTop: 4,
    fontFamily: 'Inter-Medium',
  },
  searchButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    marginBottom: SPACING * 2,
    paddingHorizontal: SPACING,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodList: {
    paddingHorizontal: SPACING / 2,
    paddingVertical: SPACING / 2,
  },
  moodItem: {
    padding: SPACING,
    borderRadius: 12,
    marginRight: SPACING,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minWidth: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  moodEmoji: {
    fontSize: 28,
    marginBottom: 6,
  },
  moodText: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'Inter-Medium',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: SPACING,
    paddingHorizontal: SPACING,
  },
  tab: {
    paddingHorizontal: SPACING,
    paddingVertical: SPACING / 2,
    borderRadius: 20,
    marginRight: SPACING / 2,
  },
  activeTab: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
  },
  tabText: {
    color: '#aaa',
    fontWeight: '500',
    fontFamily: 'Inter-Medium',
  },
  activeTabText: {
    color: '#8a2be2',
  },
  foldersList: {
    paddingVertical: SPACING / 2,
  },
  folderItem: {
    width: 140,
    height: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: SPACING,
    marginRight: SPACING,
    justifyContent: 'center',
  },
  folderIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING / 2,
  },
  folderInfo: {
    flex: 1,
  },
  folderName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  folderTrackCount: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  emptyFolders: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    padding: SPACING,
  },
  emptyFoldersText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
    marginTop: SPACING / 2,
    fontFamily: 'Inter-Regular',
  },
  loadingContainer: {
    padding: SPACING * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: SPACING,
    fontFamily: 'Inter-Medium',
  },
  errorContainer: {
    padding: SPACING * 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    borderRadius: 12,
    marginTop: SPACING,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    marginTop: SPACING / 2,
    textAlign: 'center',
    fontFamily: 'Inter-Medium',
  },
  retryButton: {
    marginTop: SPACING,
    paddingHorizontal: SPACING * 1.5,
    paddingVertical: SPACING / 2,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderRadius: 20,
  },
  retryButtonText: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  emptyContainer: {
    padding: SPACING * 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)', 
    borderRadius: 12,
    marginTop: SPACING,
  },
  emptyText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    marginTop: SPACING / 2,
    fontFamily: 'Inter-Regular',
  },
});

export default ResonanceRadioScreen;
