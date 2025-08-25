import React, { useState, useCallback, useRef } from 'react';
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
  ImageBackground,
  SafeAreaView,
  Image,
  Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';
import { useAuth } from '../contexts/AuthContext';
import { useMusicLibrary } from '../hooks/useMusicLibrary';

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

// Section types
const SECTIONS = {
  TRENDING: 'trending',
  RECENT: 'recent',
  RECOMMENDED: 'recommended'
};

const ResonanceRadioScreen = ({ navigation }) => {
  // Refs
  const flatListRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  
  // State
  const [selectedMood, setSelectedMood] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('trending');
  
  // Get music library data
  const { 
    tracks, 
    loading, 
    error,
    refreshLibrary,
    filterBySection,
    filterByMood,
    recordPlay,
    toggleFavorite,
    SECTIONS
  } = useMusicLibrary();
  
  // Filter tracks based on active tab and selected mood
  const getFilteredTracks = useCallback(() => {
    let filteredTracks = [];
    
    if (selectedMood) {
      filteredTracks = filterByMood(selectedMood);
    } else {
      filteredTracks = filterBySection(
        activeTab === 'trending' ? SECTIONS.TRENDING :
        activeTab === 'recent' ? SECTIONS.RECENT :
        SECTIONS.RECOMMENDED
      );
    }
    
    return filteredTracks;
  }, [tracks, selectedMood, activeTab]);
  
  const filteredTracks = getFilteredTracks();
  
  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refreshLibrary(selectedMood);
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshLibrary, selectedMood]);
  
  // Handle mood selection
  const handleMoodSelect = (mood) => {
    setSelectedMood(prevMood => prevMood === mood ? null : mood);
    
    // Scroll to top when changing mood
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ animated: true, offset: 0 });
    }
  };
  
  // Handle track press
  const handleTrackPress = useCallback((track) => {
    // Record the play
    recordPlay(track.id);
    
    // Navigate to player screen or play in mini-player
    // You can implement this based on your navigation structure
    console.log('Playing track:', track.title);
  }, [recordPlay]);
  
  // Render mood selector item
  const renderMoodItem = ({ item }) => {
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
  };
  
  // Render track item
  const renderTrackItem = ({ item, index }) => (
    <TouchableOpacity 
      style={styles.trackItem}
      onPress={() => handleTrackPress(item)}
      activeOpacity={0.8}
    >
      <View style={styles.trackArtworkContainer}>
        {item.artwork ? (
          <Image 
            source={{ uri: item.artwork }} 
            style={styles.trackArtwork}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.trackArtwork, styles.artworkPlaceholder]}>
            <Ionicons name="musical-notes" size={32} color="#fff" />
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
          {item.title}
        </Text>
        <Text style={styles.trackArtist} numberOfLines={1}>
          {item.artist}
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
        onPress={() => toggleFavorite(item.id)}
      >
        <Ionicons 
          name={item.favorites?.includes(auth.currentUser?.uid) ? 'heart' : 'heart-outline'} 
          size={24} 
          color={item.favorites?.includes(auth.currentUser?.uid) ? '#FF4081' : '#888'}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
  
  // Get current user and player state
  const { currentUser } = useAuth();
  const { 
    currentTrack, 
    isPlaying, 
    isLoading, 
    position, 
    duration, 
    playTrack, 
    pauseTrack, 
    resumeTrack,
    seekTo 
  } = useAudioPlayer();

  const moodFilters = [
    { id: 'happy', name: 'Happy', icon: '😊', colors: ['#FF9A9E', '#FAD0C4'] },
    { id: 'sad', name: 'Sad', icon: '😢', colors: ['#667db6', '#0082c8'] },
    { id: 'energetic', name: 'Energetic', icon: '⚡', colors: ['#FF6B35', '#F7931E'] },
    { id: 'relaxed', name: 'Relaxed', icon: '🌿', colors: ['#4ECDC4', '#44A08D'] },
    { id: 'focused', name: 'Focused', icon: '🎯', colors: ['#11998e', '#38ef7d'] },
    { id: 'nostalgic', name: 'Nostalgic', icon: '🕰️', colors: ['#8E54E9', '#4776E6'] },
    { id: 'romantic', name: 'Romantic', icon: '💕', colors: ['#DA1F62', '#FF6B9D'] },
    { id: 'angry', name: 'Intense', icon: '😤', colors: ['#f85032', '#e73827'] },
    { id: 'calm', name: 'Calm', icon: '🌊', colors: ['#667eea', '#764ba2'] }
  ];

  // Animation value for the play button
  const scaleAnim = new Animated.Value(1);
  const rotateAnim = new Animated.Value(0);

  // Load tracks based on selected mood
  const loadTracks = useCallback(async (mood = selectedMood) => {
    try {
      setIsLoadingTracks(true);
      setError(null);
      
      let tracks = [];
      if (currentUser && Math.random() > 0.7) { // 30% chance to get personalized recommendations
        tracks = await getPersonalizedRecommendations(currentUser.uid);
      } else {
        tracks = await getRecommendationsByMood(mood);
      }
      
      setTracks(tracks.map(track => ({
        id: track.mbid || `${track.artist?.name}-${track.name}`.replace(/\s+/g, '-').toLowerCase(),
        title: track.name,
        artist: track.artist?.name || 'Unknown Artist',
        artwork: track.image?.[2]?.['#text'] || 'https://via.placeholder.com/300',
        url: track.url,
        duration: track.duration ? parseInt(track.duration) / 1000 : 180, // Default to 3 minutes
        mood: mood
      })));
    } catch (err) {
      console.error('Error loading tracks:', err);
      setError('Failed to load music. Please try again.');
    } finally {
      setIsLoadingTracks(false);
      setIsRefreshing(false);
    }
  }, [selectedMood, currentUser]);

  // Handle pull-to-refresh
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadTracks();
  }, [loadTracks]);

  // Initial load
  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  // Animate play button when playing
  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      rotateAnim.setValue(0);
    }
  }, [isPlaying]);

  const getMoodColor = (moodId) => {
    const mood = moodFilters.find(m => m.id === moodId);
    return mood ? mood.colors : ['#4ECDC4', '#44A08D'];
  };

  // Handle track play
  const handlePlayTrack = async (track) => {
    try {
      // Add to listening history if user is logged in
      if (currentUser) {
        await addToListeningHistory(currentUser.uid, {
          id: track.id,
          name: track.title,
          artist: { name: track.artist },
          image: [{ '#text': track.artwork }]
        });
      }
      
      // Animate button press
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 3,
          useNativeDriver: true,
        }),
      ]).start();

      // Play the track
      await playTrack(track);
    } catch (err) {
      console.error('Error playing track:', err);
      setError('Failed to play track. Please try again.');
    }
  };

  const handlePlayPause = async () => {
    if (currentTrack) {
      if (isPlaying) {
        await pauseTrack();
      } else {
        await resumeTrack();
      }
    } else {
      // Play random track from current mood
      const tracks = getCurrentTracks();
      if (tracks.length > 0) {
        await playTrack(tracks[0]);
      }
    }
  };

  const formatTime = (timeInSeconds) => {
    if (!timeInSeconds || isNaN(timeInSeconds)) return '0:00';
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const renderProgressBall = () => {
    const progress = duration > 0 ? position / duration : 0;
    const ballPosition = progress * (width - 120); // Account for padding

    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          <View style={[styles.progressBall, { left: ballPosition }]} />
        </View>
      </View>
    );
  };

  const MoodCard = ({ mood }) => (
    <TouchableOpacity
      style={styles.moodCard}
      onPress={() => setSelectedMood(mood.id)}
    >
      <LinearGradient
        colors={selectedMood === mood.id ? mood.colors : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
        style={[styles.moodGradient, selectedMood === mood.id && styles.selectedMood]}
      >
        <Text style={styles.moodIcon}>{mood.icon}</Text>
        <Text style={[styles.moodName, selectedMood === mood.id && styles.selectedMoodName]}>
          {mood.name}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  const TrackCard = ({ track }) => (
    <TouchableOpacity
      style={styles.trackCard}
      onPress={() => handlePlayTrack(track)}
    >
      <LinearGradient
        colors={currentTrack?.id === track.id ? getMoodColor(selectedMood) : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
        style={styles.trackGradient}
      >
        <View style={styles.trackInfo}>
          <View style={styles.trackCover}>
            <Ionicons 
              name={currentTrack?.id === track.id && isPlaying ? "pause" : "play"} 
              size={20} 
              color="white" 
            />
          </View>
          <View style={styles.trackDetails}>
            <Text style={styles.trackTitle}>{track.title}</Text>
            <Text style={styles.trackArtist}>{track.artist}</Text>
          </View>
        </View>
        <Text style={styles.trackDuration}>{formatTime(track.duration)}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );

  // Animation for the play button
  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  // Render loading state
  if (loading && !isRefreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#9F7AEA" />
        <Text style={styles.loadingText}>Tuning the perfect vibe...</Text>
      </View>
    );
  }
  
  // Render error state
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="sad-outline" size={48} color="#FF6B6B" />
        <Text style={styles.errorText}>Oops! Something went wrong.</Text>
        <Text style={styles.errorSubtext}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={handleRefresh}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Animation for mood selection
  const rotateAnim = useRef(new Animated.Value(0)).current;
  
  // Get music library data
  const { 
    tracks = [], 
    loading = false, 
    error = null,
    refreshLibrary = () => {},
    filterBySection = () => [],
    filterByMood = () => [],
    recordPlay = () => {},
    toggleFavorite = () => {}
  } = useMusicLibrary?.() || {};

  // Filter tracks based on active tab and selected mood
  const getFilteredTracks = useCallback(() => {
    let filteredTracks = [];
    
    if (selectedMood) {
      filteredTracks = filterByMood(selectedMood);
    } else {
      filteredTracks = filterBySection(
        activeTab === 'trending' ? SECTIONS.TRENDING :
        activeTab === 'recent' ? SECTIONS.RECENT :
        SECTIONS.RECOMMENDED
      );
    }
    
    return filteredTracks;
  }, [tracks, selectedMood, activeTab]);
  
  const filteredTracks = getFilteredTracks();
  
  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refreshLibrary(selectedMood);
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshLibrary, selectedMood]);
  
  // Handle mood selection
  const handleMoodSelect = (moodId) => {
    setSelectedMood(prevMood => prevMood === moodId ? null : moodId);
    
    // Scroll to top when changing mood
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ animated: true, offset: 0 });
    }
  };
  
  // Handle track press
  const handleTrackPress = useCallback((track) => {
    recordPlay(track.id);
    // Navigate to player screen or play in mini-player
    console.log('Playing track:', track.title);
  }, [recordPlay]);
  
  // Format duration from seconds to MM:SS
  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.background}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Resonance Radio</Text>
            <Text style={styles.subtitle}>
              {selectedMood 
                ? `Mood: ${selectedMood.charAt(0).toUpperCase() + selectedMood.slice(1)}`
                : 'Music that matches your vibe'}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Ionicons name="settings-outline" size={24} color="#fff" />
          </TouchableOpacity>

        {/* Mood Filters */}
        <View style={styles.moodContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.moodScrollContainer}
          >
            {moodFilters.map((mood) => (
              <TouchableOpacity
                key={mood.id}
                style={styles.moodButton}
                onPress={() => {
                  setSelectedMood(mood.id);
                  loadTracks(mood.id);
                }}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={mood.colors}
                  style={[
                    styles.moodGradient,
                    selectedMood === mood.id && styles.selectedMoodGradient
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Text style={styles.moodIcon}>{mood.icon}</Text>
                  <Text style={[
                    styles.moodText,
                    selectedMood === mood.id && styles.selectedMoodText
                  ]}>
                    {mood.name}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Tracks List */}
        <ScrollView 
          style={styles.tracksContainer}
          contentContainerStyle={styles.tracksList}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#8a2be2']}
              tintColor="#8a2be2"
            />
          }
        >
          {isLoadingTracks ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#8a2be2" />
              <Text style={styles.loadingText}>Tuning into your vibe...</Text>
            </View>
          ) : tracks.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="musical-notes" size={64} color="#444" />
              <Text style={styles.emptyText}>No tracks found</Text>
              <TouchableOpacity 
                style={styles.retryButton}
                onPress={handleRefresh}
              >
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            tracks.map((track) => (
              <TouchableOpacity
                key={track.id}
                style={[
                  styles.trackItem,
                  currentTrack?.id === track.id && styles.playingTrack
                ]}
                onPress={() => handlePlayTrack(track)}
                activeOpacity={0.7}
              >
                <View style={styles.trackArtwork}>
                  {currentTrack?.id === track.id ? (
                    <Animated.View style={{ transform: [{ rotate: isPlaying ? '0deg' : '0deg' }] }}>
                      <Ionicons 
                        name={isPlaying ? 'pause' : 'play'} 
                        size={24} 
                        color="#8a2be2" 
                      />
                    </Animated.View>
                  ) : (
                    <Ionicons name="musical-note" size={20} color="#666" />
                  )}
                </View>
                <View style={styles.trackInfo}>
                  <Text 
                    style={[
                      styles.trackTitle,
                      currentTrack?.id === track.id && styles.playingTrackText
                    ]}
                    numberOfLines={1}
                  >
                    {track.title}
                  </Text>
                  <Text style={styles.trackArtist}>{track.artist}</Text>
                </View>
                <Text style={styles.trackDuration}>
                  {formatTime(track.duration)}
                </Text>
              </TouchableOpacity>
        {/* Now Playing Bar */}
        {currentTrack && (
          <TouchableOpacity 
            style={styles.nowPlayingBar}
            onPress={() => navigation.navigate('Player', { track: currentTrack })}
            activeOpacity={0.9}
          >
            <View style={styles.nowPlayingArtwork}>
              {currentTrack.artwork ? (
                <Image 
                  source={{ uri: currentTrack.artwork }} 
                  style={styles.nowPlayingArtworkImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.nowPlayingArtworkPlaceholder}>
                  <Ionicons name="musical-notes" size={20} color="#fff" />
                </View>
              )}
            </View>
            <View style={styles.nowPlayingInfo}>
              <Text style={styles.nowPlayingTitle} numberOfLines={1}>
                {currentTrack.title}
              </Text>
              <Text style={styles.nowPlayingArtist} numberOfLines={1}>
                {currentTrack.artist}
              </Text>
              <View style={styles.progressContainer}>
                <Text style={styles.timeText}>
                  {formatTime(position)}
                </Text>
                <View style={styles.progressBarContainer}>
                  <View 
                    style={[
                      styles.progressBar,
                      { 
                        width: `${(position / currentTrack.duration) * 100}%`,
                        backgroundColor: getMoodColor(selectedMood)[0]
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.timeText}>
                  {formatTime(currentTrack.duration)}
                </Text>
              </View>
            </View>
            <TouchableOpacity 
              style={[
                styles.playPauseButton,
                { backgroundColor: getMoodColor(selectedMood)[0] }
              ]}
              onPress={isPlaying ? pauseTrack : resumeTrack}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons 
                  name={isPlaying ? 'pause' : 'play'} 
                  size={24} 
                  color="#fff" 
                />
              )}
            </TouchableOpacity>
          </View>
        )}
      </LinearGradient>
    </SafeAreaView>
  );

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  background: {
    flex: 1,
    paddingBottom: 80, // Space for now playing bar
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 8,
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
  settingsButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  
  // Mood Selector
  section: {
    marginTop: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 16,
    marginBottom: 12,
    fontFamily: 'Inter-Bold',
  },
  moodList: {
    paddingHorizontal: 8,
  },
  moodItem: {
    width: 80,
    height: 100,
    borderRadius: 16,
    marginHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  moodEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  moodText: {
    fontSize: 12,
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
  
  // Tabs
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: 'rgba(159, 122, 234, 0.2)',
  },
  tabText: {
    color: '#aaa',
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  activeTabText: {
    color: '#fff',
  },
  
  // Tracks List
  tracksContainer: {
    flex: 1,
  },
  trackList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
  },
  trackArtworkContainer: {
    position: 'relative',
    marginRight: 12,
  },
  trackArtwork: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  artworkPlaceholder: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  explicitBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    width: 18,
    height: 18,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  explicitText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  trackInfo: {
    flex: 1,
    marginRight: 12,
  },
  trackTitle: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  trackArtist: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 6,
    fontFamily: 'Inter-Regular',
  },
  trackMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trackDuration: {
    color: '#666',
    fontSize: 12,
    marginRight: 12,
    fontFamily: 'Inter-Medium',
  },
  trackMood: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  favoriteButton: {
    padding: 8,
  },
  
  // Now Playing Bar
  nowPlayingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(31, 28, 71, 0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  nowPlayingArtwork: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 12,
    overflow: 'hidden',
  },
  nowPlayingArtworkImage: {
    width: '100%',
    height: '100%',
  },
  nowPlayingArtworkPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(159, 122, 234, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nowPlayingInfo: {
    flex: 1,
  },
  nowPlayingTitle: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  nowPlayingArtist: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  nowPlayingControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playPauseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#9F7AEA',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
  },
  
  // Loading and Error States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0c29',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontFamily: 'Inter-Medium',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#0f0c29',
  },
  errorText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
    fontFamily: 'Inter-Bold',
  },
  errorSubtext: {
    color: '#aaa',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'Inter-Regular',
  },
  retryButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#9F7AEA',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
  
  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
    fontFamily: 'Inter-SemiBold',
  },
  emptyStateSubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'Inter-Regular',
  },
  background: {
    flex: 1,
    padding: SPACING,
  },
  header: {
    marginBottom: SPACING * 2,
    alignItems: 'center',
    paddingHorizontal: SPACING,
    paddingVertical: SPACING / 2,
  },
  title: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    color: '#fff',
    marginBottom: 5,
    textShadowColor: 'rgba(138, 43, 226, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    fontFamily: 'Inter-Medium',
  },
  headerButton: {
    padding: 8,
  },
  recommendationContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  recommendationCard: {
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(218, 31, 98, 0.3)',
  },
  chichiRecommendation: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  chichiAvatar: {
    fontSize: 24,
    marginRight: 12,
  },
  recommendationText: {
    flex: 1,
  },
  chichiName: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
    marginBottom: 4,
  },
  recommendationMessage: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: 'white',
    lineHeight: 20,
  },
  content: {
    flex: 1,
  },
  moodContainer: {
    paddingBottom: SPACING,
    paddingRight: SPACING,
  },
  moodButton: {
    marginRight: SPACING,
    borderRadius: 15,
    overflow: 'hidden',
    width: 110,
    height: 110,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  moodGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING,
    borderRadius: 15,
  },
  selectedMoodGradient: {
    shadowColor: '#8a2be2',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 10,
  },
  moodIcon: {
    fontSize: 28,
    marginBottom: SPACING / 2,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  moodText: {
    fontSize: 12,
    color: '#ccc',
    textAlign: 'center',
    fontFamily: 'Inter-Medium',
  },
  selectedMoodText: {
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    color: '#fff',
    marginBottom: 5,
    textShadowColor: 'rgba(138, 43, 226, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  tracksContainer: {
    flex: 1,
    marginTop: SPACING,
  },
  tracksList: {
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING * 2,
  },
  loadingText: {
    marginTop: SPACING,
    color: '#aaa',
    fontFamily: 'Inter-Medium',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING * 2,
  },
  emptyText: {
    marginTop: SPACING,
    color: '#666',
    fontFamily: 'Inter-Medium',
    fontSize: 16,
  },
  retryButton: {
    marginTop: SPACING,
    paddingHorizontal: SPACING * 2,
    paddingVertical: SPACING / 2,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.5)',
  },
  retryText: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
    padding: SPACING,
    borderRadius: 8,
    marginBottom: SPACING,
  },
  errorText: {
    color: '#ff6b6b',
    marginLeft: SPACING / 2,
  },
  trackItem: {
    marginBottom: SPACING,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  trackContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING,
  },
  playingTrack: {
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
    borderLeftWidth: 3,
    borderLeftColor: '#8a2be2',
    transform: [{ scale: 1.02 }],
  },
  trackArtwork: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING,
  },
  trackInfo: {
    flex: 1,
    marginRight: SPACING,
  },
  trackTitle: {
    fontSize: 15,
    fontFamily: 'Inter-SemiBold',
    color: '#fff',
    marginBottom: 2,
  },
  trackArtist: {
    fontSize: 13,
    color: '#999',
    fontFamily: 'Inter-Regular',
  },
  trackDuration: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'Inter-Medium',
  },
  nowPlayingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(20, 20, 40, 0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(138, 43, 226, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  nowPlayingArtwork: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  nowPlayingInfo: {
    flex: 1,
    marginRight: 20,
  },
  nowPlayingTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#fff',
    marginBottom: 2,
  },
  nowPlayingArtist: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  nowPlayingControls: {
    marginLeft: 10,
  },
});

// Add required imports at the top
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMusicLibrary } from '../hooks/useMusicLibrary';
import { auth } from '../config/firebase';

export default ResonanceRadioScreen;
