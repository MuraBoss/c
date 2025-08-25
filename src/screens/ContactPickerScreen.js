import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { colors, spacing, typography } from '../theme';

const ContactPickerScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { chatType } = route.params || {};
  const { user } = useAuth();
  
  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedContacts, setSelectedContacts] = useState(new Set());

  // Fetch contacts from your backend or local storage
  useEffect(() => {
    const fetchContacts = async () => {
      try {
        // TODO: Replace with actual contact fetching logic
        const mockContacts = [
          { id: '1', name: 'John Doe', username: 'johndoe', avatar: null },
          { id: '2', name: 'Jane Smith', username: 'janesmith', avatar: null },
          { id: '3', name: 'Alex Johnson', username: 'alexj', avatar: null },
        ];
        
        setContacts(mockContacts);
        setFilteredContacts(mockContacts);
      } catch (error) {
        console.error('Error fetching contacts:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchContacts();
  }, []);

  // Filter contacts based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredContacts(contacts);
      return;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = contacts.filter(
      contact =>
        contact.name.toLowerCase().includes(query) ||
        contact.username.toLowerCase().includes(query)
    );
    
    setFilteredContacts(filtered);
  }, [searchQuery, contacts]);

  const toggleContactSelection = (contactId) => {
    const newSelection = new Set(selectedContacts);
    if (newSelection.has(contactId)) {
      newSelection.delete(contactId);
    } else {
      newSelection.add(contactId);
    }
    setSelectedContacts(newSelection);
  };

  const handleCreateChat = useCallback(() => {
    if (selectedContacts.size === 0) return;
    
    const selectedContactIds = Array.from(selectedContacts);
    
    if (chatType === 'direct' && selectedContactIds.length === 1) {
      // For direct messages, navigate to chat with the selected contact
      const contact = contacts.find(c => c.id === selectedContactIds[0]);
      navigation.navigate('Chat', {
        chatType: 'direct',
        userId: contact.id,
        chatName: contact.name
      });
    } else {
      // For group chats, navigate to group creation screen
      const selectedContactsData = contacts.filter(c => 
        selectedContactIds.includes(c.id)
      );
      
      navigation.navigate('CreateGroupChat', {
        selectedContacts: selectedContactsData
      });
    }
  }, [selectedContacts, contacts, chatType, navigation]);

  const renderContactItem = ({ item }) => {
    const isSelected = selectedContacts.has(item.id);
    
    return (
      <TouchableOpacity
        style={styles.contactItem}
        onPress={() => toggleContactSelection(item.id)}
      >
        <View style={styles.contactInfo}>
          {item.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {item.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.contactDetails}>
            <Text style={styles.contactName}>{item.name}</Text>
            <Text style={styles.contactUsername}>@{item.username}</Text>
          </View>
        </View>
        <View
          style={[
            styles.checkbox,
            isSelected && styles.checkboxSelected,
          ]}
        >
          {isSelected && (
            <Ionicons name="checkmark" size={16} color="white" />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons 
          name="search" 
          size={20} 
          color={colors.textSecondary} 
          style={styles.searchIcon} 
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity 
            style={styles.clearButton}
            onPress={() => setSearchQuery('')}
          >
            <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filteredContacts}
        renderItem={renderContactItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons 
              name="people" 
              size={64} 
              color={colors.textSecondary} 
              style={styles.emptyIcon} 
            />
            <Text style={styles.emptyText}>
              {searchQuery 
                ? 'No contacts found' 
                : 'No contacts available'}
            </Text>
            {!searchQuery && (
              <Text style={styles.emptySubtext}>
                Your contacts will appear here
              </Text>
            )}
          </View>
        }
      />

      {selectedContacts.size > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.createButton}
            onPress={handleCreateChat}
          >
            <Text style={styles.createButtonText}>
              {chatType === 'direct' ? 'Start Chat' : `Create Group (${selectedContacts.size})`}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 24,
    margin: spacing.medium,
    paddingHorizontal: spacing.medium,
  },
  searchIcon: {
    marginRight: spacing.small,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: colors.textPrimary,
    ...typography.body1,
  },
  clearButton: {
    padding: spacing.small,
    marginRight: -spacing.small,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.large,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: spacing.medium,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.medium,
  },
  avatarText: {
    ...typography.h6,
    color: colors.onPrimaryContainer,
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    ...typography.subtitle1,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  contactUsername: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.outline,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.extraLarge,
  },
  emptyIcon: {
    opacity: 0.5,
    marginBottom: spacing.medium,
  },
  emptyText: {
    ...typography.h6,
    color: colors.textPrimary,
    marginBottom: spacing.small,
    textAlign: 'center',
  },
  emptySubtext: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  footer: {
    padding: spacing.medium,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  createButton: {
    backgroundColor: colors.primary,
    borderRadius: 24,
    paddingVertical: spacing.medium,
    alignItems: 'center',
  },
  createButtonText: {
    ...typography.button,
    color: colors.onPrimary,
  },
});

export default ContactPickerScreen;
