import { useState, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { formatNumber } from '../utils/helpers';

const POSTS_PER_PAGE = 10;

const usePulseFeed = () => {
  const { currentUser } = useAuth();
  
  // State
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState(null);

  // Extract hashtags and mentions from text
  const extractHashtags = (text) => {
    const hashtags = text.match(/#\w+/g) || [];
    return [...new Set(hashtags.map(tag => tag.slice(1).toLowerCase()))];
  };

  const extractMentions = (text) => {
    const mentions = text.match(/@\w+/g) || [];
    return [...new Set(mentions.map(mention => mention.slice(1).toLowerCase()))];
  };

  // Fetch posts from API
  const fetchPosts = useCallback(async (page, limit = POSTS_PER_PAGE) => {
    try {
      // TODO: Replace with actual API call
      // This is a mock implementation
      return new Promise(resolve => {
        setTimeout(() => {
          const mockPosts = Array.from({ length: limit }, (_, i) => ({
            id: `post-${Date.now()}-${i}`,
            userId: `user-${Math.floor(Math.random() * 100)}`,
            userName: `User ${Math.floor(Math.random() * 1000)}`,
            userAvatar: '👤',
            text: `This is a sample post #${Math.floor(Math.random() * 1000)} with some @mentions and #hashtags`,
            timestamp: new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)).toISOString(),
            likes: Math.floor(Math.random() * 1000),
            comments: Math.floor(Math.random() * 100),
            shares: Math.floor(Math.random() * 50),
            isLiked: Math.random() > 0.7,
            hashtags: ['sample', 'post'],
            mentions: ['user1', 'user2']
          }));
          resolve(mockPosts);
        }, 500);
      });
    } catch (error) {
      console.error('Error fetching posts:', error);
      throw error;
    }
  }, []);

  // Load posts (initial load or refresh)
  const loadPosts = useCallback(async (refresh = false) => {
    if (isPosting) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const currentPage = refresh ? 1 : page;
      const newPosts = await fetchPosts(currentPage);
      
      setPosts(prevPosts => 
        refresh ? newPosts : [...prevPosts, ...newPosts]
      );
      
      // In a real app, we'd check if we've received fewer items than requested
      setHasMore(newPosts.length === POSTS_PER_PAGE);
      
      if (refresh) {
        setPage(2);
      } else {
        setPage(prevPage => prevPage + 1);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      setError('Failed to load posts. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, isPosting, fetchPosts]);

  // Handle pull-to-refresh
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadPosts(true);
  }, [loadPosts]);

  // Handle loading more posts
  const handleLoadMore = useCallback(() => {
    if (!loading && !refreshing && hasMore) {
      loadPosts();
    }
  }, [loading, refreshing, hasMore, loadPosts]);

  // Create a new post
  const createPost = useCallback(async (text) => {
    if (!text.trim() || isPosting) return false;
    
    setIsPosting(true);
    try {
      const newPost = {
        id: `post-${Date.now()}`,
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Anonymous',
        userAvatar: '👤',
        text: text.trim(),
        timestamp: new Date().toISOString(),
        likes: 0,
        comments: 0,
        shares: 0,
        isLiked: false,
        hashtags: extractHashtags(text),
        mentions: extractMentions(text)
      };

      // TODO: Replace with actual API call
      // await addPulsePost(newPost);
      
      // Optimistically update the UI
      setPosts(prevPosts => [newPost, ...prevPosts]);
      
      return true;
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
      return false;
    } finally {
      setIsPosting(false);
    }
  }, [currentUser, isPosting]);

  // Toggle like on a post
  const toggleLike = useCallback(async (postId) => {
    try {
      setPosts(prevPosts => 
        prevPosts.map(post => 
          post.id === postId
            ? {
                ...post,
                isLiked: !post.isLiked,
                likes: post.isLiked ? post.likes - 1 : post.likes + 1
              }
            : post
        )
      );
      
      // TODO: Replace with actual API call
      // await (post.isLiked ? unlikePost(postId) : likePost(postId));
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert on error
      setPosts(prevPosts => 
        prevPosts.map(post => 
          post.id === postId
            ? {
                ...post,
                isLiked: !post.isLiked,
                likes: post.isLiked ? post.likes + 1 : post.likes - 1
              }
            : post
        )
      );
    }
  }, []);

  // Format post text with clickable hashtags and mentions
  const formatPostText = useCallback((text) => {
    if (!text) return null;
    
    const parts = [];
    let lastIndex = 0;
    const regex = /([#@]\w+)/g;
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          text: text.substring(lastIndex, match.index),
          type: 'text'
        });
      }
      
      const content = match[0];
      const isHashtag = content.startsWith('#');
      
      parts.push({
        text: content,
        type: isHashtag ? 'hashtag' : 'mention',
        key: `${content}-${match.index}`
      });
      
      lastIndex = match.index + content.length;
    }
    
    if (lastIndex < text.length) {
      parts.push({
        text: text.substring(lastIndex),
        type: 'text'
      });
    }
    
    return parts;
  }, []);

  return {
    // State
    posts,
    loading,
    refreshing,
    hasMore,
    error,
    isPosting,
    
    // Actions
    loadPosts,
    handleRefresh,
    handleLoadMore,
    createPost,
    toggleLike,
    formatPostText,
    formatNumber
  };
};

export default usePulseFeed;
