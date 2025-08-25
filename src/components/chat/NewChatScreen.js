import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { getOrCreatePrivateChat, getOrCreateChiChiChat } from '../../services/chatService';
import { searchUsers } from '../../services/userService';

const NewChatScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Search for users when query changes
  useEffect(() => {
    const search = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }

      setLoading(true);
      setError(null);
      
      try {
        const results = await searchUsers(searchQuery);
        // Filter out current user from results
        const filteredResults = results.filter(u => u.id !== user?.uid);
        setSearchResults(filteredResults);
      } catch (err) {
        console.error('Error searching users:', err);
        setError('Failed to search users. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, user?.uid]);

  const handleStartChat = async (userData) => {
    try {
      const chatId = await getOrCreatePrivateChat(user.uid, userData.id);
      navigation.navigate('Chat', { 
        chatId,
        chatType: 'private',
        title: userData.displayName || 'Chat'
      });
    } catch (err) {
      console.error('Error starting chat:', err);
      setError('Failed to start chat. Please try again.');
    }
  };

  const handleStartChiChiChat = async () => {
    try {
      const chatId = await getOrCreateChiChiChat(user.uid);
      navigation.navigate('Chat', { 
        chatId,
        chatType: 'chichi',
        title: 'My ChiChi'
      });
    } catch (err) {
      console.error('Error starting ChiChi chat:', err);
      setError('Failed to start ChiChi chat. Please try again.');
    }
  };

  const renderUserItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.userItem}
      onPress={() => handleStartChat(item)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {item.displayName?.charAt(0) || '?'}
        </Text>
      </View>
      <Text style={styles.userName}>
        {item.displayName || 'Unknown User'}
      </Text>
      <Ionicons 
        name="chatbubble-ellipses-outline" 
        size={24} 
        color="#8a2be2" 
        style={styles.chatIcon}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons 
          name="search" 
          size={20} 
          color="#666" 
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search for users..."
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8a2be2" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : searchQuery ? (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          renderItem={renderUserItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people" size={48} color="#444" />
              <Text style={styles.emptyText}>No users found</Text>
            </View>
          }
        />
      ) : (
        <View style={styles.defaultContainer}>
          <Text style={styles.sectionTitle}>Start a new chat</Text>
          
          <TouchableOpacity 
            style={styles.optionButton}
            onPress={handleStartChiChiChat}
          >
            <View style={[styles.avatar, styles.chichiAvatar]}>
              <Ionicons name="chatbubbles" size={24} color="#fff" />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={styles.optionTitle}>Chat with ChiChi</Text>
              <Text style={styles.optionSubtitle}>Talk to your personal AI companion</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.optionButton}
            onPress={() => navigation.navigate('NewGroup')}
          >
            <View style={[styles.avatar, styles.groupAvatar]}>
              <Ionicons name="people" size={24} color="#fff" />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={styles.optionTitle}>New Group</Text>
              <Text style={styles.optionSubtitle}>Create a group chat with friends</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#666" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: '#fff',
    fontSize: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    padding: 16,
    alignItems: 'center',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    marginTop: 16,
  },
  defaultContainer: {
    flex: 1,
  },
  sectionTitle: {
    color: '#8a2be2',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  chichiAvatar: {
    backgroundColor: '#4a1d96',
  },
  groupAvatar: {
    backgroundColor: '#1e40af',
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  optionSubtitle: {
    color: '#888',
    fontSize: 14,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    marginBottom: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#8a2be2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userName: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  chatIcon: {
    marginLeft: 8,
  },
});

export default NewChatScreen;
