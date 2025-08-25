import React, { useState, useCallback, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  ScrollView,
  Image,
  Platform
} from 'react-native';
import { Video } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';

// Mock video data for demonstration
const MOCK_VIDEOS = [
  { id: '1', uri: 'https://example.com/video1.mp4', thumbnail: 'https://picsum.photos/200/300' },
  { id: '2', uri: 'https://example.com/video2.mp4', thumbnail: 'https://picsum.photos/200/301' },
  { id: '3', uri: 'https://example.com/video3.mp4', thumbnail: 'https://picsum.photos/200/302' },
];

const VibeFlowEditor = ({ route }) => {
  const navigation = useNavigation();
  const [videoDraft, setVideoDraft] = useState({
    video: null,
    music: null,
    caption: '',
    filters: [],
    trim: { start: 0, end: 0 },
    volume: 1.0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isPickingVideo, setIsPickingVideo] = useState(false);
  const [videoStatus, setVideoStatus] = useState({});
  const videoRef = useRef(null);

  // Request permissions on mount
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          alert('Sorry, we need camera roll permissions to make this work!');
        }
      }
    })();
  }, []);

  // Handle track selection from Resonance Radio
  useEffect(() => {
    if (route.params?.selectedTrack) {
      attachTrackToVideo(route.params.selectedTrack);
      // Clear the param to avoid re-triggering
      navigation.setParams({ selectedTrack: null });
    }
  }, [route.params?.selectedTrack]);

  // Pick a video from the device library
  const pickVideo = async () => {
    try {
      setIsPickingVideo(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        aspect: [9, 16],
        quality: 1,
      });

      if (!result.canceled) {
        const selectedVideo = result.assets[0];
        setVideoDraft(prev => ({
          ...prev,
          video: {
            uri: selectedVideo.uri,
            width: selectedVideo.width,
            height: selectedVideo.height,
            duration: selectedVideo.duration * 1000, // Convert to ms
          },
          trim: { start: 0, end: selectedVideo.duration * 1000 },
        }));
      }
    } catch (error) {
      console.error('Error picking video:', error);
      alert('Failed to pick video. Please try again.');
    } finally {
      setIsPickingVideo(false);
    }
  };

  // Attach a music track to the video
  const attachTrackToVideo = useCallback((track) => {
    if (!track) return;
    
    const trackData = {
      id: track.id,
      title: track.title,
      artist: track.artist || 'Unknown Artist',
      duration: track.duration || 0,
      source: track.source || 'pixabay',
      url: track.url,
      artwork: track.artwork,
    };

    setVideoDraft(prev => ({
      ...prev,
      music: trackData,
    }));

    // Show success message
    alert(`🎵 "${track.title}" attached to your video!`);
  }, []);

  // Navigate to music selection
  const selectMusic = useCallback(() => {
    navigation.navigate('ResonanceRadio', { 
      screen: 'ResonanceRadioScreen',
      params: { 
        selectMode: true,
        onTrackSelect: (track) => {
          navigation.goBack();
          attachTrackToVideo(track);
        }
      }
    });
  }, [navigation, attachTrackToVideo]);

  // Handle video playback status update
  const handleVideoStatusUpdate = useCallback((status) => {
    setVideoStatus(status);
  }, []);

  // Toggle play/pause
  const togglePlayPause = useCallback(() => {
    if (videoStatus.isPlaying) {
      videoRef.current?.pauseAsync();
    } else {
      videoRef.current?.playAsync();
    }
  }, [videoStatus.isPlaying]);

  // Handle video trim change
  const handleTrimChange = useCallback(({ start, end }) => {
    setVideoDraft(prev => ({
      ...prev,
      trim: { start, end },
    }));
  }, []);

  // Handle volume change
  const handleVolumeChange = useCallback((value) => {
    setVideoDraft(prev => ({
      ...prev,
      volume: value,
    }));
    if (videoRef.current) {
      videoRef.current.setVolumeAsync(value);
    }
  }, []);

  // Handle save/export
  const handleSave = useCallback(async () => {
    if (!videoDraft.video) {
      alert('Please select a video first');
      return;
    }

    setIsLoading(true);
    try {
      // TODO: Implement actual video processing and saving
      // This would involve:
      // 1. Trimming the video
      // 2. Adding the music track
      // 3. Applying any filters/effects
      // 4. Saving to device or uploading to server
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      alert('Video saved successfully!');
      // Navigate back or to the feed
      navigation.goBack();
    } catch (error) {
      console.error('Error saving video:', error);
      alert('Failed to save video. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [videoDraft, navigation]);

  return (
    <View style={styles.container}>
      {/* Video Preview */}
      <View style={styles.videoContainer}>
        {videoDraft.video ? (
          <Video
            ref={videoRef}
            source={{ uri: videoDraft.video.uri }}
            style={styles.video}
            resizeMode="contain"
            isLooping
            shouldPlay={false}
            onPlaybackStatusUpdate={handleVideoStatusUpdate}
            volume={videoDraft.volume}
          />
        ) : (
          <TouchableOpacity 
            style={styles.uploadButton}
            onPress={pickVideo}
            disabled={isPickingVideo}
          >
            {isPickingVideo ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="videocam" size={40} color="#fff" />
                <Text style={styles.uploadButtonText}>Select Video</Text>
              </>
            )}
          </TouchableOpacity>
        )}
        
        {videoDraft.video && (
          <View style={styles.videoControls}>
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={togglePlayPause}
              disabled={!videoDraft.video}
            >
              <Ionicons 
                name={videoStatus.isPlaying ? "pause" : "play"} 
                size={24} 
                color="#fff" 
              />
            </TouchableOpacity>
            
            <View style={styles.timeContainer}>
              <Text style={styles.timeText}>
                {formatTime(videoStatus.positionMillis || 0)} / {formatTime(videoStatus.durationMillis || 0)}
              </Text>
            </View>
            
            <View style={styles.volumeContainer}>
              <Ionicons 
                name={videoDraft.volume > 0 ? "volume-high" : "volume-mute"} 
                size={20} 
                color="#fff" 
              />
              <Slider
                style={styles.volumeSlider}
                minimumValue={0}
                maximumValue={1}
                value={videoDraft.volume}
                onValueChange={handleVolumeChange}
                minimumTrackTintColor="#fff"
                maximumTrackTintColor="rgba(255,255,255,0.3)"
                thumbTintColor="#fff"
              />
            </View>
          </View>
        )}
      </View>
      
      {/* Editor Controls */}
      <ScrollView style={styles.controlsContainer}>
        {/* Music Track Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Music</Text>
          {videoDraft.music ? (
            <View style={styles.musicTrack}>
              <Image 
                source={{ uri: videoDraft.music.artwork }} 
                style={styles.musicArtwork} 
                resizeMode="cover"
              />
              <View style={styles.musicInfo}>
                <Text style={styles.musicTitle} numberOfLines={1}>
                  {videoDraft.music.title}
                </Text>
                <Text style={styles.musicArtist} numberOfLines={1}>
                  {videoDraft.music.artist}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.changeButton}
                onPress={selectMusic}
              >
                <Text style={styles.changeButtonText}>Change</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.addMusicButton}
              onPress={selectMusic}
            >
              <Ionicons name="musical-notes" size={24} color="#8a2be2" />
              <Text style={styles.addMusicButtonText}>Add Music</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {/* Video Trim Controls (simplified) */}
        {videoDraft.video && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trim Video</Text>
            <View style={styles.trimContainer}>
              <Text style={styles.trimTime}>
                {formatTime(videoDraft.trim.start)}
              </Text>
              <View style={styles.trimSliderContainer}>
                <Slider
                  style={styles.trimSlider}
                  minimumValue={0}
                  maximumValue={videoDraft.video.duration}
                  value={videoDraft.trim.start}
                  onValueChange={(value) => handleTrimChange({ 
                    start: value, 
                    end: Math.max(value + 10000, videoDraft.trim.end) 
                  })}
                  minimumTrackTintColor="#8a2be2"
                  maximumTrackTintColor="#333"
                  thumbTintColor="#8a2be2"
                />
                <Slider
                  style={styles.trimSlider}
                  minimumValue={0}
                  maximumValue={videoDraft.video.duration}
                  value={videoDraft.trim.end}
                  onValueChange={(value) => handleTrimChange({ 
                    start: Math.min(value - 10000, videoDraft.trim.start), 
                    end: value 
                  })}
                  minimumTrackTintColor="#333"
                  maximumTrackTintColor="#8a2be2"
                  thumbTintColor="#8a2be2"
                />
              </View>
              <Text style={styles.trimTime}>
                {formatTime(videoDraft.trim.end)}
              </Text>
            </View>
          </View>
        )}
        
        {/* Caption Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Caption</Text>
          <View style={styles.captionContainer}>
            <Ionicons name="text" size={20} color="#666" style={styles.captionIcon} />
            <TextInput
              style={styles.captionInput}
              placeholder="Add a caption..."
              placeholderTextColor="#666"
              value={videoDraft.caption}
              onChangeText={(text) => setVideoDraft(prev => ({ ...prev, caption: text }))}
              maxLength={150}
              multiline
            />
            <Text style={styles.charCount}>
              {videoDraft.caption.length}/150
            </Text>
          </View>
        </View>
        
        {/* Save Button */}
        <TouchableOpacity 
          style={[
            styles.saveButton, 
            (!videoDraft.video || isLoading) && styles.saveButtonDisabled
          ]}
          onPress={handleSave}
          disabled={!videoDraft.video || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>
              {videoDraft.music ? 'Post with Sound' : 'Post'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

// Helper function to format time (ms) to MM:SS
const formatTime = (millis) => {
  if (!millis) return '0:00';
  const totalSeconds = Math.floor(millis / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 9/16,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  uploadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    borderStyle: 'dashed',
  },
  uploadButtonText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
    fontFamily: 'Inter-Medium',
  },
  videoControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  controlButton: {
    padding: 8,
  },
  timeContainer: {
    flex: 1,
    marginHorizontal: 10,
  },
  timeText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  volumeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 120,
  },
  volumeSlider: {
    flex: 1,
    height: 40,
    marginLeft: 8,
  },
  controlsContainer: {
    flex: 1,
    backgroundColor: '#111',
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    fontFamily: 'Inter-SemiBold',
  },
  addMusicButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.3)',
  },
  addMusicButtonText: {
    color: '#8a2be2',
    marginLeft: 8,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  musicTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
  },
  musicArtwork: {
    width: 50,
    height: 50,
    borderRadius: 4,
  },
  musicInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  musicTitle: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  musicArtist: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  changeButton: {
    padding: 6,
  },
  changeButtonText: {
    color: '#8a2be2',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  trimContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trimTime: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    width: 50,
    textAlign: 'center',
  },
  trimSliderContainer: {
    flex: 1,
    marginHorizontal: 8,
  },
  trimSlider: {
    height: 20,
  },
  captionContainer: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
  },
  captionIcon: {
    marginBottom: 8,
  },
  captionInput: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    minHeight: 60,
    textAlignVertical: 'top',
  },
  charCount: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'right',
    marginTop: 4,
  },
  saveButton: {
    backgroundColor: '#8a2be2',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
});

export default VibeFlowEditor;
