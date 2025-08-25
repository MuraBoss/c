import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform,
  Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

const NexusPulseCreateScreen = ({ navigation }) => {
  const [caption, setCaption] = useState('');
  const [image, setImage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('image'); // 'image' or 'video'
  
  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please enable media library access to upload images');
        return;
      }
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: activeTab === 'image' 
          ? ImagePicker.MediaTypeOptions.Images 
          : ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking media:', error);
      Alert.alert('Error', 'Failed to pick media. Please try again.');
    }
  };

  const handleSubmit = async () => {
    if (!image) {
      Alert.alert('Missing Media', 'Please select an image or video to share');
      return;
    }
    
    try {
      setIsSubmitting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // TODO: Implement actual upload logic
      console.log('Uploading:', { image, caption });
      
      // Simulate network request
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Show success and navigate back
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error('Error submitting post:', error);
      Alert.alert('Error', 'Failed to post. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Nexus Pulse</Text>
          <TouchableOpacity 
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={[styles.postButton, isSubmitting && styles.disabledButton]}
          >
            <Text style={styles.postButtonText}>
              {isSubmitting ? 'Posting...' : 'Post'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Media Type Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'image' && styles.activeTab]}
              onPress={() => {
                setActiveTab('image');
                setImage(null);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Ionicons 
                name="image" 
                size={20} 
                color={activeTab === 'image' ? '#8a2be2' : '#888'} 
              />
              <Text style={[styles.tabText, activeTab === 'image' && styles.activeTabText]}>
                Image
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'video' && styles.activeTab]}
              onPress={() => {
                setActiveTab('video');
                setImage(null);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Ionicons 
                name="videocam" 
                size={20} 
                color={activeTab === 'video' ? '#8a2be2' : '#888'} 
              />
              <Text style={[styles.tabText, activeTab === 'video' && styles.activeTabText]}>
                Video
              </Text>
            </TouchableOpacity>
          </View>

          {/* Media Upload Area */}
          {!image ? (
            <TouchableOpacity 
              style={styles.uploadArea}
              onPress={pickImage}
              activeOpacity={0.8}
            >
              <Ionicons 
                name={activeTab === 'image' ? 'image' : 'videocam'} 
                size={60} 
                color="#444" 
              />
              <Text style={styles.uploadText}>
                Tap to {activeTab === 'image' ? 'select an image' : 'select a video'}
              </Text>
              <Text style={styles.uploadSubtext}>
                {activeTab === 'image' 
                  ? 'JPG or PNG, up to 10MB' 
                  : 'MP4, up to 1 minute'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.previewContainer}>
              <Image 
                source={{ uri: image }} 
                style={styles.previewImage}
                resizeMode="cover"
              />
              <TouchableOpacity 
                style={styles.changeMediaButton}
                onPress={pickImage}
              >
                <Ionicons name="sync" size={20} color="white" />
                <Text style={styles.changeMediaText}>Change {activeTab}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Caption Input */}
          <View style={styles.captionContainer}>
            <TextInput
              style={styles.captionInput}
              placeholder={`What's happening with this ${activeTab}?`}
              placeholderTextColor="#666"
              multiline
              maxLength={2200}
              value={caption}
              onChangeText={setCaption}
            />
            <Text style={styles.charCount}>
              {caption.length}/2200
            </Text>
          </View>

          {/* Additional Options */}
          <View style={styles.optionsContainer}>
            <TouchableOpacity style={styles.optionButton}>
              <Ionicons name="location" size={20} color="#8a2be2" />
              <Text style={styles.optionText}>Add Location</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.optionButton}>
              <Ionicons name="people" size={20} color="#8a2be2" />
              <Text style={styles.optionText}>Tag Friends</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.optionButton}>
              <Ionicons name="happy" size={20} color="#8a2be2" />
              <Text style={styles.optionText}>Feeling/Activity</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Inter-Bold',
  },
  postButton: {
    backgroundColor: '#8a2be2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  disabledButton: {
    opacity: 0.5,
  },
  postButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  tabContainer: {
    flexDirection: 'row',
    margin: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  tabText: {
    color: '#888',
    marginLeft: 8,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#8a2be2',
  },
  uploadArea: {
    marginHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    height: 240,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderStyle: 'dashed',
  },
  uploadText: {
    color: '#aaa',
    fontSize: 16,
    marginTop: 12,
    fontWeight: '500',
  },
  uploadSubtext: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
  previewContainer: {
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: 12,
  },
  changeMediaButton: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  changeMediaText: {
    color: 'white',
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '500',
  },
  captionContainer: {
    margin: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
  },
  captionInput: {
    color: 'white',
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    padding: 0,
  },
  charCount: {
    color: '#666',
    textAlign: 'right',
    fontSize: 12,
    marginTop: 8,
  },
  optionsContainer: {
    marginTop: 8,
    paddingHorizontal: 16,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  optionText: {
    color: 'white',
    marginLeft: 12,
    fontSize: 15,
  },
});

export default NexusPulseCreateScreen;
