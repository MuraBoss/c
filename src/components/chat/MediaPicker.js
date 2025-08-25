import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal,
  Animated,
  Platform,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { MEDIA_TYPES } from '../../services/mediaService';
import { uploadFile } from '../../services/mediaService';

const ANIMATION_DURATION = 200;
const OPTIONS = [
  {
    id: 'camera',
    icon: 'camera',
    label: 'Camera',
    color: '#8a2be2',
    type: MEDIA_TYPES.IMAGE,
    action: 'camera'
  },
  {
    id: 'gallery',
    icon: 'images',
    label: 'Gallery',
    color: '#4CAF50',
    type: MEDIA_TYPES.IMAGE,
    action: 'gallery'
  },
  {
    id: 'video',
    icon: 'videocam',
    label: 'Video',
    color: '#FF5722',
    type: MEDIA_TYPES.VIDEO,
    action: 'video'
  },
  {
    id: 'file',
    icon: 'document',
    label: 'File',
    color: '#9C27B0',
    type: MEDIA_TYPES.FILE,
    action: 'document'
  },
  {
    id: 'location',
    icon: 'location',
    label: 'Location',
    color: '#2196F3',
    type: 'location',
    action: 'location'
  }
];

const MediaPicker = ({ 
  visible, 
  onClose, 
  onMediaSelected, 
  onUploadProgress,
  onUploadComplete,
  onError 
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  // Animate in/out
  React.useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);
  
  const handleOptionPress = async (option) => {
    try {
      let result;
      
      switch (option.action) {
        case 'camera':
          result = await handleTakePhoto();
          break;
          
        case 'gallery':
          result = await handlePickImage();
          break;
          
        case 'video':
          result = await handlePickVideo();
          break;
          
        case 'document':
          result = await handlePickDocument();
          break;
          
        case 'location':
          // Handle location sharing
          onMediaSelected({
            type: 'location',
            latitude: 0, // Will be set by the location picker
            longitude: 0, // Will be set by the location picker
            name: 'Shared Location',
            address: ''
          });
          onClose();
          return;
          
        default:
          return;
      }
      
      if (result) {
        // Notify parent about the selected media
        onMediaSelected({
          ...result,
          type: option.type
        });
        
        // If there's an upload handler, upload the file
        if (onUploadComplete && result.uri) {
          await uploadMedia(result);
        } else {
          onClose();
        }
      }
    } catch (error) {
      console.error(`Error with ${option.label}:`, error);
      onError?.(`Failed to ${option.action} ${option.type}`, error);
    }
  };
  
  const uploadMedia = async (file) => {
    try {
      setIsUploading(true);
      setUploadProgress(0);
      
      const uploadedFile = await uploadFile(
        file.uri, 
        'chat/media',
        (progress) => {
          const percent = Math.round(progress);
          setUploadProgress(percent);
          onUploadProgress?.(percent);
        }
      );
      
      onUploadComplete?.({
        ...file,
        url: uploadedFile.url,
        path: uploadedFile.path,
        mimeType: uploadedFile.mimeType,
        size: uploadedFile.size
      });
      
      onClose();
    } catch (error) {
      console.error('Error uploading file:', error);
      onError?.('Failed to upload file', error);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };
  
  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Camera permission not granted');
    }
    
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      aspect: [4, 3],
      quality: 0.8,
    });
    
    if (result.canceled) {
      return null;
    }
    
    return {
      uri: result.assets[0].uri,
      name: `photo_${Date.now()}.jpg`,
      type: 'image/jpeg',
      size: (await FileSystem.getInfoAsync(result.assets[0].uri)).size,
    };
  };
  
  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Media library permission not granted');
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });
    
    if (result.canceled) {
      return null;
    }
    
    return {
      uri: result.assets[0].uri,
      name: result.assets[0].uri.split('/').pop(),
      type: result.assets[0].mimeType || 'image/jpeg',
      size: (await FileSystem.getInfoAsync(result.assets[0].uri)).size,
    };
  };
  
  const handlePickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Media library permission not granted');
    }
    
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: false,
      quality: 1,
    });
    
    if (result.canceled) {
      return null;
    }
    
    return {
      uri: result.assets[0].uri,
      name: result.assets[0].uri.split('/').pop(),
      type: result.assets[0].mimeType || 'video/mp4',
      size: (await FileSystem.getInfoAsync(result.assets[0].uri)).size,
    };
  };
  
  const handlePickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });
    
    if (result.canceled) {
      return null;
    }
    
    return {
      uri: result.assets[0].uri,
      name: result.assets[0].name,
      type: result.assets[0].mimeType || 'application/octet-stream',
      size: result.assets[0].size,
    };
  };
  
  const renderOption = (option) => (
    <TouchableOpacity
      key={option.id}
      style={styles.option}
      onPress={() => handleOptionPress(option)}
      disabled={isUploading}
    >
      <View style={[styles.optionIcon, { backgroundColor: `${option.color}20` }]}>
        <Ionicons name={option.icon} size={28} color={option.color} />
      </View>
      <Text style={styles.optionLabel}>{option.label}</Text>
    </TouchableOpacity>
  );
  
  // Calculate the slide-up animation
  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [300, 0],
  });
  
  if (!visible) return null;
  
  return (
    <Modal
      transparent
      animationType="none"
      visible={visible}
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.overlay} 
        activeOpacity={1}
        onPress={onClose}
      >
        <Animated.View 
          style={[
            styles.container,
            { transform: [{ translateY }] }
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Send Media</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          
          {isUploading ? (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator size="large" color="#8a2be2" />
              <Text style={styles.uploadingText}>
                Uploading... {uploadProgress}%
              </Text>
            </View>
          ) : (
            <View style={styles.optionsContainer}>
              {OPTIONS.map(renderOption)}
            </View>
          )}
          
          <View style={styles.safeArea} />
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  option: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 20,
  },
  optionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionLabel: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  uploadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  safeArea: {
    height: Platform.OS === 'ios' ? 34 : 0,
  },
});

export default MediaPicker;
