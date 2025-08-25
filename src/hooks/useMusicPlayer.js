import { useState, useEffect, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

// Mock data for tracks
const mockTracks = [
  {
    id: '1',
    title: 'Midnight City',
    artist: 'M83',
    duration: 243,
    mood: 'energetic',
    artwork: 'https://i.scdn.co/image/ab67616d00001e02e6f407c7f3a0ec98845e4431',
    url: 'https://example.com/tracks/1.mp3',
  },
  {
    id: '2',
    title: 'Redbone',
    artist: 'Childish Gambino',
    duration: 327,
    mood: 'chill',
    artwork: 'https://i.scdn.co/image/ab67616d00001e02c1b5c4c9f5a8c0b3e6f3e3e3',
    url: 'https://example.com/tracks/2.mp3',
  },
  // Add more mock tracks as needed
];

const useMusicPlayer = (initialMood = null) => {
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackInstance, setPlaybackInstance] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tracks, setTracks] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [selectedMood, setSelectedMood] = useState(initialMood);
  
  const progressUpdateInterval = useRef(null);

  // Initialize audio mode
  useEffect(() => {
    const setupAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
      } catch (e) {
        console.error('Failed to set audio mode', e);
      }
    };

    setupAudio();

    return () => {
      if (playbackInstance) {
        playbackInstance.unloadAsync();
      }
      if (progressUpdateInterval.current) {
        clearInterval(progressUpdateInterval.current);
      }
    };
  }, []);

  // Load tracks based on selected mood
  useEffect(() => {
    if (selectedMood) {
      loadTracksForMood(selectedMood);
    }
  }, [selectedMood]);

  // Set up the playback instance
  useEffect(() => {
    if (tracks.length > 0 && !currentTrack) {
      setCurrentTrack(tracks[0]);
      setCurrentTrackIndex(0);
    }
  }, [tracks]);

  // Handle track changes
  useEffect(() => {
    if (currentTrack) {
      loadTrack(currentTrack);
    }
  }, [currentTrack]);

  const loadTracksForMood = useCallback((mood) => {
    // In a real app, this would be an API call to fetch tracks by mood
    const filteredTracks = mockTracks.filter(track => 
      mood ? track.mood === mood : true
    );
    setTracks(filteredTracks);
    
    if (filteredTracks.length > 0) {
      setCurrentTrack(filteredTracks[0]);
      setCurrentTrackIndex(0);
    }
  }, []);

  const loadTrack = async (track) => {
    if (!track) return;

    try {
      setIsLoading(true);
      
      // In a real app, you would load the actual audio file
      // For now, we'll simulate loading with a timeout
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Create a new playback instance
      const { sound } = await Audio.Sound.createAsync(
        { uri: track.url },
        { shouldPlay: false },
        onPlaybackStatusUpdate
      );
      
      // Unload previous instance if it exists
      if (playbackInstance) {
        await playbackInstance.unloadAsync();
      }
      
      setPlaybackInstance(sound);
      setDuration(track.duration);
      setProgress(0);
      
      // Start playing if it was playing before
      if (isPlaying) {
        await sound.playAsync();
      }
      
      // Start progress updates
      startProgressUpdates();
      
    } catch (error) {
      console.error('Error loading track:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onPlaybackStatusUpdate = (status) => {
    if (status.isLoaded) {
      if (status.didJustFinish) {
        // Track finished playing, play next one
        playNext();
      }
    }
  };

  const startProgressUpdates = () => {
    // Clear any existing interval
    if (progressUpdateInterval.current) {
      clearInterval(progressUpdateInterval.current);
    }
    
    // Update progress every second
    progressUpdateInterval.current = setInterval(() => {
      setProgress(prev => {
        // If we've reached the end, don't go further
        if (prev >= duration) {
          clearInterval(progressUpdateInterval.current);
          return duration;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const play = async () => {
    if (!playbackInstance) return;
    
    try {
      await playbackInstance.playAsync();
      setIsPlaying(true);
      startProgressUpdates();
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      console.error('Error playing track:', error);
    }
  };

  const pause = async () => {
    if (!playbackInstance) return;
    
    try {
      await playbackInstance.pauseAsync();
      setIsPlaying(false);
      
      if (progressUpdateInterval.current) {
        clearInterval(progressUpdateInterval.current);
        progressUpdateInterval.current = null;
      }
      
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      console.error('Error pausing track:', error);
    }
  };

  const togglePlayPause = async () => {
    if (isPlaying) {
      await pause();
    } else {
      await play();
    }
  };

  const playNext = async () => {
    if (tracks.length === 0) return;
    
    const nextIndex = (currentTrackIndex + 1) % tracks.length;
    setCurrentTrack(tracks[nextIndex]);
    setCurrentTrackIndex(nextIndex);
    
    // Reset progress
    setProgress(0);
    
    // Continue playing if it was playing before
    if (isPlaying) {
      await play();
    }
  };

  const playPrevious = async () => {
    if (tracks.length === 0) return;
    
    const prevIndex = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    setCurrentTrack(tracks[prevIndex]);
    setCurrentTrackIndex(prevIndex);
    
    // Reset progress
    setProgress(0);
    
    // Continue playing if it was playing before
    if (isPlaying) {
      await play();
    }
  };

  const seekTo = async (position) => {
    if (!playbackInstance) return;
    
    try {
      await playbackInstance.setPositionAsync(position * 1000); // Convert to milliseconds
      setProgress(position);
    } catch (error) {
      console.error('Error seeking track:', error);
    }
  };

  const selectMood = (mood) => {
    setSelectedMood(mood);
  };

  return {
    // State
    currentTrack,
    isPlaying,
    progress,
    duration,
    isLoading,
    tracks,
    selectedMood,
    
    // Actions
    play,
    pause,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    selectMood,
    loadTracksForMood,
  };
};

export default useMusicPlayer;
