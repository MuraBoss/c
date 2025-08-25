import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  Keyboard,
  Platform,
  KeyboardAvoidingView
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getStatusBarHeight } from 'react-native-status-bar-height';
import { searchEsportsContent } from '../services/esports/searchService';
import { debounce } from 'lodash';

import EsportsFeatureWrapper from '../components/EsportsFeatureWrapper';
import OptimizedImage from '../components/OptimizedImage';
import { trackScreenView, trackEvent, trackError } from '../utils/esportsAnalytics';

const EsportsSearchScreen = () => {
  const navigation = useNavigation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Track screen view when component mounts
  useEffect(() => {
    trackScreenView('EsportsSearchScreen');
  }, []);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (searchQuery) => {
      if (!searchQuery.trim()) {
        setResults([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        trackEvent('esports_search', { query: searchQuery });
        
        const searchResults = await searchEsportsContent(searchQuery, {
          includeMatches: true,
          includeTeams: true,
          includePlayers: true,
          includeArticles: true,
          limit: 20,
        });
        
        setResults(searchResults);
        setHasSearched(true);
      } catch (error) {
        console.error('Search error:', error);
        trackError('search_error', error, { query: searchQuery });
      } finally {
        setLoading(false);
      }
    }, 500),
    []
  );

  // Update search when query changes
  useEffect(() => {
    setLoading(true);
    debouncedSearch(query);
    
    return () => {
      debouncedSearch.cancel();
    };
  }, [query, debouncedSearch]);

  const handleClearSearch = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    Keyboard.dismiss();
  };

  const renderSearchResult = ({ item }) => {
    let iconName = 'document-text-outline';
    let iconColor = '#8A2BE2';
    
    switch (item.type) {
      case 'match':
        iconName = 'trophy-outline';
        iconColor = '#FFD700';
        break;
      case 'team':
        iconName = 'people-outline';
        iconColor = '#4ECDC4';
        break;
      case 'player':
        iconName = 'person-outline';
        iconColor = '#FF6B6B';
        break;
      case 'article':
      default:
        iconName = 'document-text-outline';
        break;
    }

    return (
      <TouchableOpacity 
        style={styles.resultItem}
        onPress={() => {
          trackEvent('esports_search_result_click', { 
            type: item.type, 
            id: item.id,
            position: results.indexOf(item) + 1,
          });
          
          // Navigate to appropriate detail screen based on result type
          navigation.navigate('EsportsDetail', { 
            item,
            screenTitle: item.title,
          });
        }}
      >
        <View style={[styles.resultIcon, { backgroundColor: `${iconColor}20` }]}>
          <Ionicons name={iconName} size={20} color={iconColor} />
        </View>
        
        <View style={styles.resultContent}>
          <Text style={styles.resultTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.resultSubtitle} numberOfLines={1}>
            {item.subtitle || item.league?.name || item.team?.name || ''}
          </Text>
        </View>
        
        <Ionicons name="chevron-forward" size={20} color="#666" />
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#8A2BE2" />
          <Text style={styles.emptyText}>Searching...</Text>
        </View>
      );
    }

    if (hasSearched && results.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color="#444" />
          <Text style={styles.emptyText}>No results found</Text>
          <Text style={styles.emptySubtext}>Try different keywords</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="search-outline" size={64} color="#444" />
        <Text style={styles.emptyText}>Search for matches, teams, players, or news</Text>
      </View>
    );
  };

  return (
    <EsportsFeatureWrapper 
      featureName="esports_search"
      onError={(err) => {
        console.error('Esports search error:', err);
        trackError('esports_search_error', err);
      }}
    >
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? getStatusBarHeight() + 10 : 0}
      >
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#8A8A8A" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search esports..."
              placeholderTextColor="#8A8A8A"
              value={query}
              onChangeText={setQuery}
              autoFocus={true}
              returnKeyType="search"
              clearButtonMode="while-editing"
              onSubmitEditing={() => Keyboard.dismiss()}
            />
            {query.length > 0 && (
              <TouchableOpacity 
                style={styles.clearButton}
                onPress={handleClearSearch}
              >
                <Ionicons name="close-circle" size={20} color="#8A8A8A" />
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity 
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Searches / Popular Searches could go here */}
        
        {/* Search Results */}
        <FlatList
          data={results}
          renderItem={renderSearchResult}
          keyExtractor={(item, index) => `${item.type}-${item.id || index}`}
          contentContainerStyle={styles.resultsList}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={renderEmptyState()}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListHeaderComponent={
            results.length > 0 ? (
              <Text style={styles.resultsHeader}>
                {results.length} {results.length === 1 ? 'result' : 'results'} found
              </Text>
            ) : null
          }
        />
      </KeyboardAvoidingView>
    </EsportsFeatureWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingTop: getStatusBarHeight() + 10,
    backgroundColor: '#1A1A2E',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A3A',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFF',
    fontSize: 16,
    paddingVertical: 8,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  cancelButton: {
    padding: 8,
    marginLeft: 8,
  },
  cancelButtonText: {
    color: '#8A2BE2',
    fontSize: 16,
    fontWeight: '500',
  },
  resultsList: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  resultsHeader: {
    color: '#8A8A8A',
    fontSize: 14,
    padding: 16,
    paddingBottom: 8,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1E1E2E',
  },
  resultIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  resultContent: {
    flex: 1,
    marginRight: 12,
  },
  resultTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  resultSubtitle: {
    color: '#8A8A8A',
    fontSize: 14,
  },
  separator: {
    height: 1,
    backgroundColor: '#2A2A3A',
    marginLeft: 64,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    color: '#FFF',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#8A8A8A',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
});

export default EsportsSearchScreen;
