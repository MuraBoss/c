import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createPost } from '../services/firebaseService';

const PulsePostScreen = ({ navigation }) => {
  const [postContent, setPostContent] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [status, setStatus] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const handlePost = async () => {
    if (!postContent.trim()) {
      Alert.alert('Error', 'Please add some content to your post');
      return;
    }

    setIsPosting(true);
    try {
      const postData = {
        type: 'pulse',
        content: postContent.trim(),
        hashtags: hashtags.split(' ').filter(tag => tag.startsWith('#')),
        status: status.trim(),
        userId: 'current-user-id', // Replace with actual user ID
        username: 'UserName', // Replace with actual username
        level: 17, // Replace with actual user level
        mood: 'chill' // Replace with detected mood
      };

      await createPost(postData);
      Alert.alert('Success', 'Your pulse has been posted!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to post. Please try again.');
      console.error('Post creation error:', error);
    } finally {
      setIsPosting(false);
    }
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
          <Text style={styles.headerTitle}>Create Pulse</Text>
          <TouchableOpacity 
            style={[styles.postButton, (!postContent.trim() || isPosting) && styles.disabledButton]}
            onPress={handlePost}
            disabled={!postContent.trim() || isPosting}
          >
            <LinearGradient
              colors={postContent.trim() && !isPosting ? ['#DA1F62', '#8A2BE2'] : ['#333', '#444']}
              style={styles.postButtonGradient}
            >
              <Text style={styles.postButtonText}>
                {isPosting ? 'Posting...' : 'Post'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.content}
        >
          {/* Main Content Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>What's on your mind?</Text>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
              style={styles.textInputContainer}
            >
              <TextInput
                style={styles.mainTextInput}
                value={postContent}
                onChangeText={setPostContent}
                placeholder="Share your thoughts, experiences, or discoveries..."
                placeholderTextColor="#8A8A8A"
                multiline
                maxLength={500}
                textAlignVertical="top"
                autoFocus
              />
            </LinearGradient>
            <Text style={styles.characterCount}>
              {postContent.length}/500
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
                placeholder="#mood #vibes #chiMMi"
                placeholderTextColor="#8A8A8A"
              />
            </LinearGradient>
          </View>

          {/* Status Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Short Status</Text>
            <LinearGradient
              colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
              style={styles.inputContainer}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#8A2BE2" style={styles.inputIcon} />
              <TextInput
                style={styles.textInput}
                value={status}
                onChangeText={setStatus}
                placeholder="Add a quick status..."
                placeholderTextColor="#8A8A8A"
                maxLength={100}
              />
            </LinearGradient>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['rgba(218, 31, 98, 0.2)', 'rgba(138, 43, 226, 0.2)']}
                style={styles.actionGradient}
              >
                <Ionicons name="happy-outline" size={24} color="#DA1F62" />
                <Text style={styles.actionText}>Emoji</Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['rgba(76, 205, 196, 0.2)', 'rgba(68, 160, 141, 0.2)']}
                style={styles.actionGradient}
              >
                <Ionicons name="location-outline" size={24} color="#4ECDC4" />
                <Text style={styles.actionText}>Location</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Preview */}
          {postContent.trim() && (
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
                <Text style={styles.previewContent}>{postContent}</Text>
                {hashtags && (
                  <Text style={styles.previewHashtags}>{hashtags}</Text>
                )}
              </LinearGradient>
            </View>
          )}
        </KeyboardAvoidingView>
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
  inputSection: {
    marginBottom: 25,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: 'white',
    marginBottom: 10,
  },
  textInputContainer: {
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    minHeight: 120,
  },
  mainTextInput: {
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    lineHeight: 24,
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 16,
  },
  characterCount: {
    textAlign: 'right',
    color: '#8A8A8A',
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    marginTop: 5,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 25,
  },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  actionText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 14,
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
    backgroundColor: 'rgba(218, 31, 98, 0.3)',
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
  previewContent: {
    color: 'white',
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  previewHashtags: {
    color: '#DA1F62',
    fontFamily: 'Inter-Medium',
    fontSize: 12,
  },
});

export default PulsePostScreen;
