import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity, Image, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');

const FeedScreen = () => {
  const [posts, setPosts] = useState([]);
  const [currentMood, setCurrentMood] = useState('chill');
  const [expandedPost, setExpandedPost] = useState(null);
  const scrollViewRef = useRef();

  // Mock posts data matching Figma design
  const mockPosts = [
    {
      id: '1',
      type: 'nexus',
      user: 'UserName',
      level: 17,
      content: 'Just tried the new matcha latte at my favorite café 🍵✨ Feeling energized and ready to take on the day! Who else loves cozy mornings like this? 🌸☕',
      imageUrl: 'https://api.builder.io/api/v1/image/assets/TEMP/25805b85ee9b7ab1a9bb9121e0ef8891b372b99b?width=700',
      timestamp: new Date(),
      mood: 'chill',
      likes: 122,
      comments: 122,
      shares: 122,
      tags: ['#Games', '#Games', '#Games', '#Games']
    },
    {
      id: '2',
      type: 'pulse',
      user: 'UserName',
      level: 17,
      title: 'Unlock the Ultimate Kawaii Beat Pack!',
      content: 'We just dropped a collection of playful, neon-inspired tracks for all aspiring DJs. Listen now and level up your vibes!',
      timestamp: new Date(),
      mood: 'hype',
      likes: 122,
      comments: 122,
      shares: 122
    },
    {
      id: '3',
      type: 'video',
      user: 'UserName',
      level: 17,
      title: 'Epic Neon Skateboard Tricks in the Dreamscape Park',
      videoUrl: 'https://api.builder.io/api/v1/image/assets/TEMP/61062145447ec0868596d5f130d7ab97b80b951b?width=640',
      timestamp: new Date(),
      mood: 'hype',
      likes: 122,
      comments: 122,
      shares: 122,
      viewers: 122
    }
  ];

  useEffect(() => {
    setPosts(mockPosts);
  }, []);

  const getMoodColor = (mood) => {
    const moodColors = {
      chill: ['#4ECDC4', '#44A08D'],
      deep: ['#667eea', '#764ba2'],
      'night-drive': ['#2C3E50', '#4A569D'],
      romance: ['#DA1F62', '#FF6B9D'],
      hype: ['#FF6B35', '#F7931E'],
      focus: ['#11998e', '#38ef7d'],
      sad: ['#667db6', '#0082c8'],
      party: ['#f093fb', '#f5576c'],
      experimental: ['#4776E6', '#8E54E9']
    };
    return moodColors[mood] || moodColors.chill;
  };

  const handlePostTap = (postId) => {
    if (expandedPost === postId) {
      setExpandedPost(null);
    } else {
      setExpandedPost(postId);
    }
  };

  const NexusPostCard = ({ post }) => (
    <TouchableOpacity 
      style={[styles.postCard, expandedPost === post.id && styles.expandedPost]} 
      onPress={() => handlePostTap(post.id)}
    >
      <View style={[styles.postContainer, { backgroundColor: '#3F3F3F', borderColor: '#00D0FF' }]}>
        {/* Profile Section */}
        <TouchableOpacity style={styles.profileSection}>
          <View style={styles.profileAvatar}>
            <View style={styles.avatarBorder}>
              <View style={styles.avatarInner} />
            </View>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.username}>@{post.user}</Text>
            <View style={styles.levelContainer}>
              <Text style={styles.levelText}>LV. {post.level}</Text>
              <View style={styles.levelProgress} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Tags */}
        <View style={styles.tagsContainer}>
          {post.tags?.slice(0, 4).map((tag, index) => (
            <TouchableOpacity key={index} style={styles.tagBox}>
              <Text style={styles.tagText}>{tag}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Main Image */}
        <Image source={{ uri: post.imageUrl }} style={styles.postImage} />

        {/* Interaction Panel */}
        <BlurView intensity={30} style={styles.interactionPanel}>
          <View style={styles.interactionButtons}>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="chatbubble" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.comments}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="star" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.likes}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="share" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.shares}</Text>
            </TouchableOpacity>
          </View>
        </BlurView>

        {/* Status Text */}
        <Text style={styles.statusText}>{post.content}</Text>
      </View>
    </TouchableOpacity>
  );

  const PulsePostCard = ({ post }) => (
    <TouchableOpacity 
      style={[styles.postCard, expandedPost === post.id && styles.expandedPost]} 
      onPress={() => handlePostTap(post.id)}
    >
      <View style={[styles.postContainer, { backgroundColor: '#3F3F3F', borderColor: '#00D0FF' }]}>
        {/* Profile Section */}
        <TouchableOpacity style={styles.profileSection}>
          <View style={styles.profileAvatar}>
            <View style={styles.avatarBorder}>
              <View style={styles.avatarInner} />
            </View>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.username}>@{post.user}</Text>
            <View style={styles.levelContainer}>
              <Text style={styles.levelText}>LV. {post.level}</Text>
              <View style={styles.levelProgress} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Blog Content */}
        <View style={styles.blogContent}>
          <Text style={styles.blogTitle}>{post.title}</Text>
        </View>

        {/* Interaction Panel */}
        <BlurView intensity={30} style={styles.interactionPanel}>
          <View style={styles.interactionButtons}>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="chatbubble" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.comments}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="star" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.likes}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="share" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.shares}</Text>
            </TouchableOpacity>
          </View>
        </BlurView>

        {/* Snippet Text */}
        <Text style={styles.snippetText}>{post.content}</Text>
      </View>
    </TouchableOpacity>
  );

  const VideoPostCard = ({ post }) => (
    <TouchableOpacity 
      style={[styles.videoCard, expandedPost === post.id && styles.expandedPost]} 
      onPress={() => handlePostTap(post.id)}
    >
      <View style={[styles.videoContainer, { backgroundColor: '#3F3F3F', borderColor: '#00D0FF' }]}>
        {/* Video Content */}
        <Image source={{ uri: post.videoUrl }} style={styles.videoImage} />
        
        {/* Video Title */}
        <View style={styles.videoTitleContainer}>
          <Text style={styles.videoTitle}>{post.title}</Text>
        </View>

        {/* Video Interactions */}
        <BlurView intensity={30} style={styles.videoInteractionPanel}>
          <TouchableOpacity style={styles.viewerButton}>
            <Ionicons name="eye" size={24} color="#AA16FF" />
            <Text style={styles.viewerCount}>{post.viewers}</Text>
          </TouchableOpacity>
          
          <View style={styles.videoInteractionButtons}>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="chatbubble" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.comments}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="star" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.likes}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.interactionButton}>
              <Ionicons name="share" size={24} color="#AA16FF" />
              <Text style={styles.interactionCount}>{post.shares}</Text>
            </TouchableOpacity>
          </View>
        </BlurView>
      </View>
    </TouchableOpacity>
  );

  const renderPost = (post) => {
    switch (post.type) {
      case 'nexus':
        return <NexusPostCard key={post.id} post={post} />;
      case 'pulse':
        return <PulsePostCard key={post.id} post={post} />;
      case 'video':
        return <VideoPostCard key={post.id} post={post} />;
      default:
        return <NexusPostCard key={post.id} post={post} />;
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
          <Text style={styles.headerTitle}>chiMMi</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="search-outline" size={24} color="#DA1F62" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="notifications-outline" size={24} color="#DA1F62" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Mood Indicator */}
        <View style={styles.moodContainer}>
          <LinearGradient
            colors={getMoodColor(currentMood)}
            style={styles.currentMoodIndicator}
          >
            <Text style={styles.currentMoodText}>Current Vibe: {currentMood}</Text>
          </LinearGradient>
        </View>

        {/* Feed */}
        <ScrollView 
          ref={scrollViewRef}
          style={styles.feed}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.feedContent}
          snapToInterval={height}
          snapToAlignment="start"
          decelerationRate="fast"
        >
          {posts.map((post) => renderPost(post))}
        </ScrollView>

        {/* Floating Action Button */}
        <TouchableOpacity style={styles.fab}>
          <LinearGradient
            colors={['#DA1F62', '#8A2BE2']}
            style={styles.fabGradient}
          >
            <Ionicons name="add" size={24} color="white" />
          </LinearGradient>
        </TouchableOpacity>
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
  headerTitle: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: '#DA1F62',
    textShadowColor: 'rgba(218, 31, 98, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 15,
  },
  headerButton: {
    padding: 5,
  },
  moodContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  currentMoodIndicator: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  currentMoodText: {
    color: 'white',
    fontFamily: 'Inter-Medium',
    fontSize: 12,
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  // Post Card Styles
  postCard: {
    marginVertical: 10,
    borderRadius: 40,
    overflow: 'hidden',
  },
  expandedPost: {
    transform: [{ scale: 1.02 }],
    elevation: 10,
    shadowColor: '#00D0FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  postContainer: {
    borderRadius: 40,
    borderWidth: 1,
    padding: 10,
    minHeight: 351,
  },
  // Profile Section
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  profileAvatar: {
    width: 96,
    height: 96,
    marginRight: 12,
  },
  avatarBorder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: '#00D0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#666',
  },
  profileInfo: {
    flex: 1,
  },
  username: {
    color: 'black',
    fontFamily: 'Inter-Bold',
    fontSize: 15,
    marginBottom: 5,
  },
  levelContainer: {
    flexDirection: 'column',
  },
  levelText: {
    color: 'black',
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    letterSpacing: -0.3,
  },
  levelProgress: {
    width: 61,
    height: 2,
    backgroundColor: '#00D0FF',
    marginTop: 2,
  },
  // Tags
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    position: 'absolute',
    top: 7,
    right: 10,
    gap: 5,
  },
  tagBox: {
    borderWidth: 1,
    borderColor: '#AA16FF',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: 'transparent',
  },
  tagText: {
    color: 'black',
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    letterSpacing: -0.3,
  },
  // Post Image
  postImage: {
    width: 350,
    height: 268,
    borderRadius: 30,
    alignSelf: 'center',
    marginVertical: 10,
  },
  // Interaction Panel
  interactionPanel: {
    position: 'absolute',
    right: 10,
    top: 191,
    width: 91,
    height: 123,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  interactionButtons: {
    alignItems: 'center',
    gap: 16,
  },
  interactionButton: {
    alignItems: 'center',
    gap: 4,
  },
  interactionCount: {
    color: 'black',
    fontFamily: 'Poppins',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.408,
  },
  // Status Text
  statusText: {
    color: 'black',
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    letterSpacing: -0.3,
    marginTop: 10,
    paddingHorizontal: 20,
    lineHeight: 14,
  },
  // Blog Content
  blogContent: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  blogTitle: {
    color: 'black',
    fontFamily: 'Inter-Bold',
    fontSize: 15,
    letterSpacing: -0.3,
    textAlign: 'center',
    maxWidth: 277,
  },
  snippetText: {
    color: 'black',
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    letterSpacing: -0.3,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 20,
    lineHeight: 14,
  },
  // Video Styles
  videoCard: {
    marginVertical: 10,
    borderRadius: 40,
    overflow: 'hidden',
    height: 634,
  },
  videoContainer: {
    borderRadius: 40,
    borderWidth: 1,
    height: 634,
    position: 'relative',
  },
  videoImage: {
    width: 320,
    height: 597,
    borderRadius: 20,
    alignSelf: 'center',
    marginTop: 16,
  },
  videoTitleContainer: {
    position: 'absolute',
    bottom: 60,
    left: 37,
    width: 119,
  },
  videoTitle: {
    color: 'black',
    fontFamily: 'Inter-Bold',
    fontSize: 10,
    letterSpacing: -0.3,
    lineHeight: 12,
  },
  videoInteractionPanel: {
    position: 'absolute',
    right: 20,
    bottom: 60,
    width: 91,
    height: 154,
    borderRadius: 20,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
  },
  viewerButton: {
    alignItems: 'center',
    gap: 4,
  },
  viewerCount: {
    color: 'black',
    fontFamily: 'Poppins',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.408,
  },
  videoInteractionButtons: {
    alignItems: 'center',
    gap: 16,
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    elevation: 8,
    shadowColor: '#DA1F62',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
