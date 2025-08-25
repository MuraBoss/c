import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Dimensions,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import usePulseFeed from '../hooks/usePulseFeed';
import { formatTimeAgo } from '../utils/helpers';

const { width } = Dimensions.get('window');

const PulseFeedScreen = ({ navigation }) => {
  const [newPostText, setNewPostText] = useState('');
  const {
    posts,
    loading,
    refreshing,
    hasMore,
    error,
    isPosting,
    loadPosts,
    handleRefresh,
    handleLoadMore,
    createPost,
    toggleLike,
    formatPostText,
    formatNumber
  } = usePulseFeed();

  const handlePost = async () => {
    if (!newPostText.trim()) return;
    
    const success = await createPost(newPostText);
    if (success) {
      setNewPostText('');
      Keyboard.dismiss();
    }
  };

  const renderPost = ({ item }) => {
    const formattedText = formatPostText(item.text);
    
    return (
      <View style={styles.postContainer}>
        <View style={styles.postHeader}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>{item.userAvatar}</Text>
          </View>
          <View style={styles.postHeaderContent}>
            <Text style={styles.postUsername}>{item.userName}</Text>
            <Text style={styles.postTime}>{formatTimeAgo(item.timestamp)}</Text>
          </View>
        </View>
        
        <View style={styles.postContent}>
          <Text style={styles.postText}>
            {formattedText}
          </Text>
        </View>
        
        <View style={styles.postActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => toggleLike(item.id)}
          >
            <Ionicons 
              name={item.isLiked ? 'heart' : 'heart-outline'} 
              size={20} 
              color={item.isLiked ? '#FF3B30' : '#888'} 
            />
            <Text style={[styles.actionText, item.isLiked && styles.likedText]}>
              {item.likes > 0 ? formatNumber(item.likes) : 'Like'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="chatbubble-outline" size={20} color="#888" />
            <Text style={styles.actionText}>
              {item.comments > 0 ? formatNumber(item.comments) : 'Comment'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="arrow-redo-outline" size={20} color="#888" />
            <Text style={styles.actionText}>
              {item.shares > 0 ? formatNumber(item.shares) : 'Share'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render loading state
  if (loading && posts.length === 0) {
    return (
      <LinearGradient colors={['#0a0a0a', '#1a1a2e', '#16213e']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8a2be2" />
          <Text style={styles.loadingText}>Loading Pulse Feed...</Text>
        </View>
      </LinearGradient>
    );
  }

  // Render empty state
  if (!loading && posts.length === 0) {
    return (
      <LinearGradient colors={['#0a0a0a', '#1a1a2e', '#16213e']} style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="pulse" size={64} color="#8a2be2" />
          <Text style={styles.emptyStateText}>No posts yet. Be the first to share something!</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <LinearGradient colors={['#0a0a0a', '#1a1a2e', '#16213e']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Pulse Feed</Text>
        </View>

        {/* New Post Input */}
        <View style={styles.newPostContainer}>
          <TextInput
            style={styles.postInput}
            placeholder="What's on your mind?"
            placeholderTextColor="#666"
            multiline
            value={newPostText}
            onChangeText={setNewPostText}
            maxLength={500}
          />
          <TouchableOpacity 
            style={[styles.postButton, (!newPostText.trim() || isPosting) && styles.postButtonDisabled]}
            onPress={handlePost}
            disabled={!newPostText.trim() || isPosting}
          >
            {isPosting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.postButtonText}>Post</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Error message */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Posts List */}
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feedContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#8a2be2']}
              tintColor="#8a2be2"
            />
          }
        />
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  // Container & Layout
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  gradient: {
    flex: 1,
  },

  // Header
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#fff',
  },

  // New Post Input
  newPostContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  postInput: {
    backgroundColor: '#1e1e2e',
    borderRadius: 8,
    padding: 12,
    color: '#fff',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
    fontFamily: 'Inter-Regular',
  },
  postButton: {
    backgroundColor: '#8a2be2',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  postButtonDisabled: {
    backgroundColor: '#4a4a6a',
    opacity: 0.7,
  },
  postButtonText: {
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
  },

  // Feed Content
  feedContent: {
    padding: 12,
  },
  
  // Post Styles
  postContainer: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
  },
  postHeaderContent: {
    flex: 1,
  },
  postUsername: {
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
  },
  postTime: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  postContent: {
    marginBottom: 12,
  },
  postText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'Inter-Regular',
  },
  postActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  actionText: {
    color: '#888',
    marginLeft: 6,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  likedText: {
    color: '#ff3b30',
  },

  // Loading & Empty States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#fff',
    marginTop: 12,
    fontFamily: 'Inter-Medium',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    lineHeight: 24,
  },
  errorContainer: {
    padding: 12,
    backgroundColor: '#2a1a2e',
    margin: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ff3b30',
  },
  errorText: {
    color: '#ff6b6b',
    fontFamily: 'Inter-Medium',
  },

  // Text Formatting
  hashtag: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  mention: {
    color: '#4DABF7',
    fontFamily: 'Inter-SemiBold',
  },
  // Avatar Styles
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
  },
  postHeaderContent: {
    flex: 1,
  },
  postUsername: {
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
  },
  postTime: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  postContent: {
    marginBottom: 12,
  },
  postText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'Inter-Regular',
  },
  postActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  actionText: {
    color: '#888',
    marginLeft: 6,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  likedText: {
    color: '#ff3b30',
  },

  // Text Formatting
  hashtag: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  mention: {
    color: '#4DABF7',
    fontFamily: 'Inter-SemiBold',
  }
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 20,
  },
  postInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    color: '#FFFFFF',
    maxHeight: 100,
    marginRight: 10,
  },
  postButton: {
    backgroundColor: '#8a2be2',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  postButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
  },
  
  // Post Item
  postContainer: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  postHeaderContent: {
    flex: 1,
    marginLeft: 10,
  },
  postUsername: {
    color: '#FFFFFF',
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
  },
  postTime: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  postMenuButton: {
    padding: 5,
  },
  postText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 10,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 15,
  },
  actionText: {
    color: '#888',
    marginLeft: 5,
    fontSize: 13,
  },
  likedText: {
    color: '#FF3B30',
  },
  
  // Hashtags and Mentions
  hashtag: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  mention: {
    color: '#4DABF7',
    fontFamily: 'Inter-SemiBold',
  },
  
  // Feed Content
  feedContent: {
    paddingBottom: 20,
  },

  // Loading container
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter-Medium',
  },
  
  // Error text
  errorText: {
    color: '#FF6B6B',
    textAlign: 'center',
    margin: 20,
    fontFamily: 'Inter-Medium',
  },
  
  // Empty state
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    color: '#888',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    fontFamily: 'Inter-Medium',
  },
  // Container & Layout
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  gradient: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#fff',
    marginTop: 12,
    fontFamily: 'Inter-Medium',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    lineHeight: 24,
  },
  errorContainer: {
    padding: 12,
    backgroundColor: '#2a1a2e',
    margin: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#ff3b30',
  },
  errorText: {
    color: '#ff6b6b',
    fontFamily: 'Inter-Medium',
  },

  // Header
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontFamily: 'Inter-Bold',
  },

  // New Post Input
  newPostContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  postInput: {
    backgroundColor: '#1e1e2e',
    borderRadius: 8,
    padding: 12,
    color: '#fff',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
    fontFamily: 'Inter-Regular',
  },
  postButton: {
    backgroundColor: '#8a2be2',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  postButtonDisabled: {
    backgroundColor: '#4a4a6a',
    opacity: 0.7,
  },
  postButtonText: {
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
  },

  // Feed Content
  feedContent: {
    padding: 12,
  },
  
  // Post Styles
  postContainer: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
  },
  postHeaderContent: {
    flex: 1,
  },
  postUsername: {
    color: '#fff',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
  },
  postTime: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  postContent: {
    marginBottom: 12,
  },
  postText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: 'Inter-Regular',
  },
  postActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  actionText: {
    color: '#888',
    marginLeft: 6,
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  likedText: {
    color: '#ff3b30',
  },

  // Text Formatting
  hashtag: {
    color: '#8a2be2',
    fontFamily: 'Inter-SemiBold',
  },
  mention: {
    color: '#4DABF7',
    fontFamily: 'Inter-SemiBold',
  }
});

export default PulseFeedScreen;
