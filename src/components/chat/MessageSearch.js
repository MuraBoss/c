import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme';

const MessageSearch = ({ messages, onSelect, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Debounce search to improve performance
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length > 1) {
        const results = messages.filter(message => 
          message.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          message.caption?.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setSearchResults(results);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, messages]);

  const handleSelectMessage = useCallback((message) => {
    onSelect(message);
    Keyboard.dismiss();
  }, [onSelect]);

  const renderSearchResult = ({ item }) => (
    <TouchableOpacity 
      style={styles.resultItem}
      onPress={() => handleSelectMessage(item)}
    >
      <View style={styles.messagePreview}>
        <Text style={styles.sender} numberOfLines={1}>
          {item.senderName || 'You'}
        </Text>
        <Text style={styles.messageContent} numberOfLines={1}>
          {item.content || item.caption || 'Media message'}
        </Text>
        <Text style={styles.timestamp}>
          {new Date(item.createdAt).toLocaleString()}
        </Text>
      </View>
    </TouchableOpacity>
  );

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
          placeholder="Search messages..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {searchQuery.length > 1 && (
        <View style={styles.resultsContainer}>
          {searchResults.length > 0 ? (
            <FlatList
              data={searchResults}
              renderItem={renderSearchResult}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.resultsList}
            />
          ) : (
            <View style={styles.noResults}>
              <Ionicons 
                name="search-outline" 
                size={48} 
                color={colors.textSecondary} 
                style={styles.noResultsIcon} 
              />
              <Text style={styles.noResultsText}>
                {searchQuery.length > 0 
                  ? 'No messages found' 
                  : 'Type to search messages'}
              </Text>
            </View>
          )}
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
    borderRadius: 20,
    margin: spacing.medium,
    paddingHorizontal: spacing.medium,
    height: 48,
  },
  searchIcon: {
    marginRight: spacing.small,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    ...typography.body1,
    paddingVertical: 0,
    height: '100%',
  },
  closeButton: {
    padding: spacing.small,
    marginRight: -spacing.small,
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  resultsList: {
    paddingBottom: spacing.medium,
  },
  resultItem: {
    padding: spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  messagePreview: {
    flex: 1,
  },
  sender: {
    ...typography.subtitle2,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  messageContent: {
    ...typography.body2,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  timestamp: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  noResults: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.extraLarge,
  },
  noResultsIcon: {
    opacity: 0.5,
    marginBottom: spacing.medium,
  },
  noResultsText: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default MessageSearch;
