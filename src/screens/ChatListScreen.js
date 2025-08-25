import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChat } from '../contexts/EnhancedChatContext';
import { CHAT_TYPES } from '../data/chatTypes';
import { colors, spacing, typography } from '../theme';

const ChatListScreen = ({ navigation }) => {
  const { chats, loadChats, loading, startDirectChat, startChiChiChat, joinWorldChat } = useChat();
  const [refreshing, setRefreshing] = useState(false);
  
  // Load chats on initial render
  useEffect(() => {
    loadChats();
  }, [loadChats]);
  
  // Handle pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadChats();
    } finally {
      setRefreshing(false);
    }
  }, [loadChats]);
  
  // Navigate to chat screen
  const navigateToChat = (chat) => {
    if (chat.type === CHAT_TYPES.DIRECT) {
      navigation.navigate('Chat', {
        chatId: chat.id,
        chatType: 'direct',
        chatName: chat.name || 'Direct Message'
      });
    } else if (chat.type === CHAT_TYPES.CHI_CHI) {
      navigation.navigate('Chat', {
        chatId: chat.id,
        chatType: 'chichi',
        chatName: 'ChiChi AI'
      });
    } else if (chat.type === CHAT_TYPES.WORLD) {
      navigation.navigate('Chat', {
        chatId: chat.id,
        chatType: 'world',
        chatName: 'ChiChi World'
      });
    } else {
      navigation.navigate('Chat', {
        chatId: chat.id,
        chatType: 'group',
        chatName: chat.name || 'Group Chat'
      });
    }
  };
  
  // Start a new chat
  const startNewChat = (type) => {
    if (type === 'chichi') {
      startChiChiChat().then(chatId => {
        if (chatId) {
          navigation.navigate('Chat', {
            chatId,
            chatType: 'chichi',
            chatName: 'ChiChi AI'
          });
        }
      });
    } else if (type === 'world') {
      joinWorldChat().then(chatId => {
        if (chatId) {
          navigation.navigate('Chat', {
            chatId,
            chatType: 'world',
            chatName: 'ChiChi World'
          });
        }
      });
    } else {
      // For direct messages, navigate to contact picker first
      navigation.navigate('ContactPicker', { chatType: 'direct' });
    }
  };

  // Format last message time
  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const messageTime = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diffMs = now - messageTime;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return messageTime.toLocaleDateString();
  };

  // Render chat list item
  const renderChatItem = ({ item: chat }) => {
    const lastMessage = chat.lastMessage?.content || 'No messages yet';
    const lastMessageTime = chat.updatedAt ? formatLastMessageTime(chat.updatedAt) : '';
    const unreadCount = chat.unreadCount || 0;
    
    return (
      <TouchableOpacity
        style={styles.chatItem}
        onPress={() => navigateToChat(chat)}
      >
        <View style={styles.avatarContainer}>
          {chat.avatar ? (
            <Image source={{ uri: chat.avatar }} style={styles.avatar} />
          ) : (
            <LinearGradient
              colors={['#DA1F62', '#8A2BE2']}
              style={styles.avatarPlaceholder}
            >
              <Text style={styles.avatarText}>
                {chat.name?.charAt(0).toUpperCase() || 'C'}
              </Text>
            </LinearGradient>
          )}
          {chat.type === CHAT_TYPES.GROUP && (
            <View style={styles.groupBadge}>
              <Ionicons name="people" size={12} color="white" />
            </View>
          )}
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.chatHeader}>
            <Text style={styles.chatName} numberOfLines={1}>
              {chat.name || 'New Chat'}
            </Text>
            <Text style={styles.timestamp}>
              {lastMessageTime}
            </Text>
          </View>
          
          <View style={styles.lastMessageContainer}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              {lastMessage}
            </Text>
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
        </View>

        <FlatList
          data={chats}
          renderItem={renderChatItem}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubbles" size={64} color={colors.textSecondary} />
              <Text style={styles.emptyText}>No chats yet</Text>
              <Text style={styles.emptySubtext}>Start a new conversation!</Text>
            </View>
          }
          ListHeaderComponent={
            <View style={styles.quickActions}>
              <TouchableOpacity 
                style={styles.quickAction}
                onPress={() => startNewChat('direct')}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#4CAF50' }]}>
                  <Ionicons name="person-add" size={24} color="white" />
                </View>
                <Text style={styles.quickActionText}>New Chat</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.quickAction}
                onPress={() => startNewChat('chichi')}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#2196F3' }]}>
                  <Ionicons name="chatbubbles" size={20} color="white" />
                </View>
                <Text style={styles.quickActionText}>ChiChi AI</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.quickAction}
                onPress={() => startNewChat('world')}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#9C27B0' }]}>
                  <Ionicons name="globe" size={20} color="white" />
                </View>
                <Text style={styles.quickActionText}>World Chat</Text>
              </TouchableOpacity>
            </View>
          }
        />
        
        {loading && !refreshing && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  quickAction: {
    alignItems: 'center',
    flex: 1,
  },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.small,
  },
  quickActionText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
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
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  newChatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(218, 31, 98, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    color: '#8A8A8A',
    marginTop: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.extraLarge,
    backgroundColor: colors.background,
  },
  emptyText: {
    ...typography.h6,
    color: colors.textPrimary,
    marginTop: spacing.medium,
    marginBottom: spacing.small,
  },
  emptySubtext: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  listContent: {
    flexGrow: 1,
    backgroundColor: colors.background,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: spacing.medium,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceVariant,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
  },
  avatarText: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  groupBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  unreadCount: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  chatInfo: {
    flex: 1,
    marginRight: spacing.small,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  chatName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: colors.onPrimaryContainer,
    flex: 1,
    marginRight: 10,
  },
  timestamp: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#8A8A8A',
  },
  lastMessageContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#B0B0B0',
    flex: 1,
    marginRight: 10,
    borderRadius: 10,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    fontSize: 12,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
});

export default ChatListScreen;
