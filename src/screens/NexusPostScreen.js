import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, Alert, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { createPost, uploadFile } from '../services/firebaseService';

const { width } = Dimensions.get('window');

const NexusPostScreen = ({ navigation }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const pickImage = async (useCamera = false) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant camera roll permissions to upload images.');
        return;
      }

      let result;
      if (useCamera) {
        const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
        if (cameraStatus !== 'granted') {
          Alert.alert('Permission needed', 'Please grant camera permissions to take photos.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
        });
      }

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
      console.error('Image picker error:', error);
    }
  };

  const handlePost = async () => {
    if (!selectedImage) {
      Alert.alert('Error', 'Please select an image to post');
      return;
    }

    setIsPosting(true);
    try {
      // Upload image to Firebase Storage
      const response = await fetch(selectedImage.uri);
      const blob = await response.blob();
      const imagePath = `nexus-posts/${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const imageUrl = await uploadFile(blob, imagePath);

      const postData = {
        type: 'nexus',
        imageUrl: imageUrl,
        caption: caption.trim(),
        hashtags: hashtags.split(' ').filter(tag => tag.startsWith('#')),
        userId: 'current-user-id', // Replace with actual user ID
        username: 'UserName', // Replace with actual username
        level: 17, // Replace with actual user level
        mood: 'chill' // Replace with detected mood
      };

      await createPost(postData);
      Alert.alert('Success', 'Your nexus pulse has been posted!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to post. Please try again.');
      console.error('Post creation error:', error);
    } finally {
      setIsPosting(false);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#DA1F62" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Nexus Pulse</Text>
          <TouchableOpacity 
            style={[styles.postButton, (!selectedImage || isPosting) && styles.disabledButton]}
            onPress={handlePost}
            disabled={!selectedImage || isPosting}
          >
            <LinearGradient
              colors={selectedImage && !isPosting ? ['#4ECDC4', '#44A08D'] : ['#333', '#444']}
              style={styles.postButtonGradient}
            >
              <Text style={styles.postButtonText}>
                {isPosting ? 'Posting...' : 'Post'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Image Selection */}
          <View style={styles.imageSection}>
            {selectedImage ? (
              <View style={styles.selectedImageContainer}>
                <Image source={{ uri: selectedImage.uri }} style={styles.selectedImage} />
                <TouchableOpacity style={styles.removeImageButton} onPress={removeImage}>
                  <Ionicons name="close-circle" size={24} color="#DA1F62" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="image-outline" size={48} color="#8A8A8A" />
                <Text style={styles.placeholderText}>Select an image to share</Text>
              </View>
            )}
          </View>

          {/* Image Selection Buttons */}
          <View style={styles.imageButtons}>
            <TouchableOpacity 
              style={styles.imageButton} 
              onPress={() => pickImage(true)}
            >
              <LinearGradient
                colors={['#DA1F62', '#8A2BE2']}
                style={styles.imageButtonGradient}
              >
                <Ionicons name="camera" size={20} color="white" />
                <Text style={styles.imageButtonText}>Camera</Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.imageButton} 
              onPress={() => pickImage(false)}
            >
              <LinearGradient
                colors={['#4ECDC4', '#44A08D']}
                style={styles.imageButtonGradient}
              >
                <Ionicons name="images" size={20} color="white" />
                <Text style={styles.imageButtonText}>Gallery</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Caption Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Caption</Text>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
              style={styles.inputContainer}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#4ECDC4" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                value={caption}
                onChangeText={setCaption}
                placeholder="Write a caption for your image..."
                placeholderTextColor="#8A8A8A"
                multiline
                maxLength={250}
              />
            </LinearGradient>
            <Text style={styles.characterCount}>
              {caption.length}/250
            </Text>
          </View>

          {/* Hashtags Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Hashtags</Text>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
              style={styles.inputContainer}
            >
              <Ionicons name="hash" size={20} color="#DA1F62" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                value={hashtags}
                onChangeText={setHashtags}
                placeholder="#photography #vibes #chiMMi"
                placeholderTextColor="#8A8A8A"
              />
            </LinearGradient>
          </View>

          {/* Preview */}
          {selectedImage && (
            <View style={styles.previewSection}>
              <Text style={styles.previewLabel}>Preview</Text>
              <LinearGradient
                colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
                style={styles.previewContainer}
              >
                <View style={styles.previewHeader}>
                  <View style={styles.previewAvatar}>
                    <Text style={styles.previewAvatarText}>U</Text>
                  </View>
                  <View>
                    <Text style={styles.previewUsername}>@UserName</Text>
                    <Text style={styles.previewLevel}>LV. 17</Text>
                  </View>
                </View>
                <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
                {caption && (
                  <Text style={styles.previewCaption}>{caption}</Text>
                )}
                {hashtags && (
                  <Text style={styles.previewHashtags}>{hashtags}</Text>
                )}
              </LinearGradient>
            </View>
          )}
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(218, 31, 98, 0.2)',
  },
  headerButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  postButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  disabledButton: {
    opacity: 0.5,
  },
  postButtonGradient: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  postButtonText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 14,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  imageSection: {
    marginBottom: 20,
  },
  selectedImageContainer: {
    position: 'relative',
    borderRadius: 15,
    overflow: 'hidden',
  },
  selectedImage: {
    width: '100%',
    height: 250,
    borderRadius: 15,
  },
  removeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
  },
  imagePlaceholder: {
    height: 250,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  placeholderText: {
    color: '#8A8A8A',
    fontFamily: 'Inter-Medium',
    fontSize: 16,
    marginTop: 10,
  },
  imageButtons: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 25,
  },
  imageButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imageButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  imageButtonText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 14,
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: 'white',
    marginBottom: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 15,
    paddingVertical: 12,
    minHeight: 50,
  },
  inputIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  textInput: {
    flex: 1,
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    lineHeight: 22,
  },
  characterCount: {
    textAlign: 'right',
    color: '#8A8A8A',
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    marginTop: 5,
  },
  previewSection: {
    marginTop: 20,
  },
  previewLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    marginBottom: 10,
  },
  previewContainer: {
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  previewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(76, 205, 196, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  previewAvatarText: {
    color: 'white',
    fontFamily: 'Inter-Bold',
    fontSize: 16,
  },
  previewUsername: {
    color: 'white',
    fontFamily: 'Inter-Bold',
    fontSize: 14,
  },
  previewLevel: {
    color: '#8A8A8A',
    fontFamily: 'Inter-Regular',
    fontSize: 12,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    marginBottom: 10,
  },
  previewCaption: {
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  previewHashtags: {
    color: '#4ECDC4',
    fontFamily: 'Inter-Medium',
    fontSize: 12,
  },
});

export default NexusPostScreen;
