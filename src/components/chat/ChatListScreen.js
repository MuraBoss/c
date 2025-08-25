import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  Image,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useChat } from '../../contexts/ChatContext';
import { useAuth } from '../../contexts/AuthContext';
import { getOrCreateChiChiChat } from '../../services/chatService';
import PropTypes from 'prop-types';

const ChatListScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { rooms, loading, error, setActiveRoom } = useChat();
  const [refreshing, setRefreshing] = useState(false);
  
  // Ensure user has a ChiChi chat
  useEffect(() => {
    const ensureChiChiChat = async () => {
      if (user?.uid) {
        try {
          await getOrCreateChiChiChat(user.uid);
        } catch (error) {
          console.error('Error ensuring ChiChi chat:', error);
        }
      }
    };
    
    ensureChiChiChat();
  }, [user?.uid]);
  
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    // Refresh logic would go here
    setTimeout(() => setRefreshing(false), 1000);
  }, []);
  
  const navigateToChat = useCallback((room) => {
    setActiveRoom(room);
    navigation.navigate('Chat', { 
      chatId: room.id, 
      chatType: room.type,
      title: room.name
    });
  }, [navigation, setActiveRoom]);
  
  const renderChatItem = useCallback(({ item }) => {
    const lastMessage = item.lastMessage || {};
    const isUnread = item.unreadCount > 0;
    const isChiChi = item.type === 'chichi';
    const isWorld = item.type === 'world';
    
    return (
      <TouchableOpacity 
        style={styles.chatItem}
        onPress={() => navigateToChat(item)}
      >
        <View style={styles.avatarContainer}>
          {isChiChi ? (
            <View style={[styles.avatar, styles.chichiAvatar]}>
              <Ionicons name="chatbubbles" size={24} color="#fff" />
            </View>
          ) : isWorld ? (
            <View style={[styles.avatar, styles.worldAvatar]}>
              <Ionicons name="earth" size={24} color="#fff" />
            </View>
          ) : (
            <View style={[styles.avatar, styles.userAvatar]}>
              <Text style={styles.avatarText}>
                {item.name?.charAt(0) || '?'}
              </Text>
            </View>
          )}
          {isUnread && <View style={styles.unreadBadge} />}
        </View>
        
        <View style={styles.chatContent}>
          <View style={styles.chatHeader}>
            <Text 
              style={[styles.chatName, isUnread && styles.unreadChatName]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {lastMessage.timestamp && (
              <Text style={styles.timeText}>
                {lastMessage.timestamp.toDate().toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </Text>
            )}
          </View>
          
          <View style={styles.messagePreview}>
            {lastMessage.content ? (
              <Text 
                style={[styles.previewText, isUnread && styles.unreadPreviewText]}
                numberOfLines={1}
              >
                {lastMessage.senderId === user?.uid ? 'You: ' : ''}
                {lastMessage.content}
              </Text>
            ) : (
              <Text style={styles.noMessagesText}>
                No messages yet
              </Text>
            )}
          </View>
          
          {isUnread && (
            <View style={styles.unreadCountContainer}>
              <Text style={styles.unreadCountText}>
                {item.unreadCount > 9 ? '9+' : item.unreadCount}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [user?.uid, navigateToChat]);
  
  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Messages</Text>
      <TouchableOpacity style={styles.newChatButton}>
        <Ionicons name="add" size={24} color="#8a2be2" />
      </TouchableOpacity>
    </View>
  );
  
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color="#555" />
      <Text style={styles.emptyStateTitle}>No conversations yet</Text>
      <Text style={styles.emptyStateText}>
        Start a new conversation with a friend or ChiChi
      </Text>
    </View>
  );
  
  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8a2be2" />
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <FlatList
        data={rooms}
        keyExtractor={(item) => item.id}
        renderItem={renderChatItem}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#8a2be2']}
            tintColor="#8a2be2"
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#0f172a',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  newChatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: '#1a1a2e',
    marginBottom: 8,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 8,
  },
  avatarContainer: {
    marginRight: 12,
    position: 'relative',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#333',
  },
  chichiAvatar: {
    backgroundColor: '#4a1d96',
  },
  worldAvatar: {
    backgroundColor: '#1e40af',
  },
  userAvatar: {
    backgroundColor: '#8a2be2',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  unreadBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#8a2be2',
    borderWidth: 2,
    borderColor: '#1a1a2e',
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginRight: 8,
  },
  unreadChatName: {
    color: '#fff',
    fontWeight: 'bold',
  },
  timeText: {
    fontSize: 12,
    color: '#888',
  },
  messagePreview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewText: {
    flex: 1,
    fontSize: 14,
    color: '#aaa',
    marginRight: 8,
  },
  unreadPreviewText: {
    color: '#fff',
    fontWeight: '500',
  },
  noMessagesText: {
    color: '#666',n    fontStyle: 'italic',
  },
  unreadCountContainer: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: [{ translateY: -10 }],
    backgroundColor: '#8a2be2',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default ChatListScreen;
