import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ActivityIndicator,
  Modal,
  Dimensions,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { MEDIA_TYPES } from '../../services/mediaService';
import { getFileExtension } from '../../utils/helpers';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MEDIA_CONTAINER_SIZE = SCREEN_WIDTH * 0.7;
const PREVIEW_SIZE = SCREEN_WIDTH * 0.6;

export const MediaPreview = ({ 
  media, 
  onRemove, 
  onSend, 
  isOutgoing = false,
  isUploading = false,
  uploadProgress = 0
}) => {
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  const handlePress = useCallback(() => {
    if (media.type === MEDIA_TYPES.IMAGE || media.type === MEDIA_TYPES.VIDEO) {
      setFullscreenVisible(true);
    }
  }, [media.type]);
  
  const handleVideoError = useCallback((error) => {
    console.error('Video playback error:', error);
    setVideoError(true);
  }, []);
  
  const handleImageError = useCallback(() => {
    console.error('Failed to load image');
    setImageError(true);
  }, []);
  
  const renderMedia = () => {
    if (isUploading) {
      return (
        <View style={[styles.mediaContainer, styles.uploadingContainer]}>
          <ActivityIndicator size="large" color="#8a2be2" />
          <Text style={styles.uploadingText}>
            {Math.round(uploadProgress)}% Uploaded
          </Text>
        </View>
      );
    }
    
    switch (media.type) {
      case MEDIA_TYPES.IMAGE:
        return (
          <Image
            source={{ uri: media.uri }}
            style={styles.media}
            resizeMode="cover"
            onError={handleImageError}
          />
        );
        
      case MEDIA_TYPES.VIDEO:
        if (videoError) {
          return (
            <View style={[styles.mediaContainer, styles.errorContainer]}>
              <Ionicons name="alert-circle" size={48} color="#ef4444" />
              <Text style={styles.errorText}>Couldn't load video</Text>
            </View>
          );
        }
        
        return (
          <View style={styles.videoContainer}>
            <Video
              source={{ uri: media.uri }}
              style={styles.media}
              resizeMode="cover"
              useNativeControls={false}
              isLooping
              shouldPlay
              onError={handleVideoError}
            />
            <View style={styles.videoOverlay}>
              <Ionicons name="play" size={32} color="#fff" />
            </View>
          </View>
        );
        
      case MEDIA_TYPES.FILE:
        return (
          <View style={[styles.mediaContainer, styles.fileContainer]}>
            <Ionicons 
              name={getFileIcon(media.extension)} 
              size={48} 
              color="#8a2be2" 
            />
            <Text 
              style={styles.fileName} 
              numberOfLines={1} 
              ellipsizeMode="middle"
            >
              {media.name}
            </Text>
            <Text style={styles.fileSize}>
              {formatFileSize(media.size)}
            </Text>
          </View>
        );
        
      default:
        return null;
    }
  };
  
  const getFileIcon = (extension) => {
    const icons = {
      // Documents
      pdf: 'document-text',
      doc: 'document-text',
      docx: 'document-text',
      xls: 'document-text',
      xlsx: 'document-text',
      ppt: 'document-text',
      pptx: 'document-text',
      txt: 'document-text',
      // Default
      default: 'document'
    };
    
    return icons[extension] || icons.default;
  };
  
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  
  return (
    <View style={[styles.container, isOutgoing ? styles.outgoing : styles.incoming]}>
      <TouchableOpacity 
        style={styles.mediaWrapper}
        onPress={handlePress}
        activeOpacity={0.8}
        disabled={isUploading || media.type === MEDIA_TYPES.FILE}
      >
        {renderMedia()}
      </TouchableOpacity>
      
      {onRemove && !isUploading && (
        <TouchableOpacity 
          style={styles.removeButton}
          onPress={onRemove}
        >
          <Ionicons name="close-circle" size={24} color="#ef4444" />
        </TouchableOpacity>
      )}
      
      {/* Fullscreen Modal */}
      <Modal
        visible={fullscreenVisible}
        transparent={false}
        onRequestClose={() => setFullscreenVisible(false)}
      >
        <View style={styles.fullscreenContainer}>
          <TouchableOpacity 
            style={styles.closeButton}
            onPress={() => setFullscreenVisible(false)}
          >
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
          
          {media.type === MEDIA_TYPES.IMAGE && (
            <Image
              source={{ uri: media.uri }}
              style={styles.fullscreenMedia}
              resizeMode="contain"
            />
          )}
          
          {media.type === MEDIA_TYPES.VIDEO && !videoError && (
            <Video
              source={{ uri: media.uri }}
              style={styles.fullscreenMedia}
              resizeMode="contain"
              useNativeControls
              shouldPlay
              isLooping
            />
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 4,
    maxWidth: '80%',
    alignSelf: 'flex-start',
  },
  outgoing: {
    alignSelf: 'flex-end',
  },
  incoming: {
    alignSelf: 'flex-start',
  },
  mediaWrapper: {
    position: 'relative',
  },
  mediaContainer: {
    width: MEDIA_CONTAINER_SIZE,
    height: MEDIA_CONTAINER_SIZE * 0.75,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(26, 26, 46, 0.8)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  videoContainer: {
    width: MEDIA_CONTAINER_SIZE,
    height: MEDIA_CONTAINER_SIZE * 0.75,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  fileContainer: {
    padding: 16,
    backgroundColor: '#1a1a2e',
  },
  fileName: {
    color: '#fff',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    maxWidth: '100%',
  },
  fileSize: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },
  removeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 4,
  },
  uploadingContainer: {
    backgroundColor: 'rgba(26, 26, 46, 0.9)',
  },
  uploadingText: {
    color: '#fff',
    marginTop: 8,
    fontSize: 12,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  errorText: {
    color: '#ef4444',
    marginTop: 8,
    textAlign: 'center',
  },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenMedia: {
    width: SCREEN_WIDTH,
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default MediaPreview;
