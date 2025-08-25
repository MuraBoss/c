import React, { useCallback, useRef, useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Platform,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';

const SearchResults = ({
  results = [],
  query = '',
  onSelect,
  onClose,
  loading = false,
  hasMore = false,
  onLoadMore = () => {},
  currentUserId,
}) => {
  const { theme } = useTheme();
  const [selectedId, setSelectedId] = useState(null);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef(null);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  // Animate in
  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 10,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Highlight matching text in message content
  const highlightText = useCallback((text) => {
    if (!query) return text;
    
    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) => {
      const isMatch = part.toLowerCase() === query.toLowerCase();
      return isMatch ? (
        <Text 
          key={i} 
          style={[styles.highlightedText, { backgroundColor: theme.colors.searchHighlight }]}
        >
          {part}
        </Text>
      ) : (
        <Text key={i}>{part}</Text>
      );
    });
  }, [query, theme.colors.searchHighlight]);

  const handleSelect = useCallback((item) => {
    setSelectedId(item.id);
    onSelect?.(item);
    
    // Animate highlight
    setHighlightIndex(results.findIndex(r => r.id === item.id));
    setTimeout(() => setHighlightIndex(-1), 2000);
  }, [onSelect, results]);

  const renderItem = useCallback(({ item, index }) => {
    const isOwnMessage = item.senderId === currentUserId;
    const isHighlighted = highlightIndex === index;
    
    return (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.resultItem,
          {
            backgroundColor: isHighlighted 
              ? theme.colors.primary + '20' 
              : selectedId === item.id 
                ? theme.colors.surfaceHighlight 
                : 'transparent',
            borderLeftWidth: 3,
            borderLeftColor: isOwnMessage ? theme.colors.primary : 'transparent',
          },
        ]}
        onPress={() => handleSelect(item)}
        activeOpacity={0.7}
      >
        <View style={styles.messagePreview}>
          <Text 
            style={[
              styles.senderName,
              { 
                color: isOwnMessage ? theme.colors.primary : theme.colors.text,
                fontWeight: '500',
              },
            ]}
            numberOfLines={1}
          >
            {isOwnMessage ? 'You' : item.senderName}
          </Text>
          
          <Text 
            style={[
              styles.messageText, 
              { color: theme.colors.text },
              item.content?.length > 100 && styles.longMessage,
            ]}
            numberOfLines={2}
          >
            {highlightText(item.content || '')}
          </Text>
          
          <View style={styles.footer}>
            <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
              {new Date(item.createdAt?.toDate?.() || item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            
            {item.isEdited && (
              <Text style={[styles.editedText, { color: theme.colors.textSecondary }]}>
                • Edited
              </Text>
            )}
            
            {item.media?.length > 0 && (
              <View style={styles.mediaIndicator}>
                <Ionicons 
                  name={item.media[0].type?.startsWith('image/') ? 'image' : 'document'} 
                  size={12} 
                  color={theme.colors.textSecondary} 
                />
                <Text style={[styles.mediaText, { color: theme.colors.textSecondary }]}>
                  {item.media.length > 1 ? `${item.media.length} attachments` : '1 attachment'}
                </Text>
              </View>
            )}
          </View>
        </View>
        
        <Ionicons 
          name="chevron-forward" 
          size={20} 
          color={theme.colors.textSecondary} 
        />
      </TouchableOpacity>
    );
  }, [currentUserId, handleSelect, highlightIndex, highlightText, selectedId, theme.colors]);

  const renderFooter = useCallback(() => {
    if (!loading && !hasMore) {
      if (results.length === 0) {
        return (
          <View style={styles.emptyState}>
            <Ionicons 
              name="search" 
              size={48} 
              color={theme.colors.textSecondary} 
              style={styles.emptyIcon}
            />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No messages found
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Try different search terms
            </Text>
          </View>
        );
      }
      return null;
    }
    
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    );
  }, [loading, hasMore, results.length, theme.colors]); 

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          backgroundColor: theme.colors.background,
          transform: [{ translateY: slideAnim }],
          opacity: fadeAnim,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.resultsCount, { color: theme.colors.text }]}>
          {results.length} {results.length === 1 ? 'result' : 'results'} for "{query}"
        </Text>
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={onClose}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons 
            name="close" 
            size={24} 
            color={theme.colors.textSecondary} 
          />
        </TouchableOpacity>
      </View>
      
      <FlatList
        ref={flatListRef}
        data={results}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        onEndReached={hasMore ? onLoadMore : null}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        initialNumToRender={10}
        maxToRenderPerBatch={5}
        updateCellsBatchingPeriod={50}
        windowSize={10}
      />
      
      {/* Jump to message button */}
      {selectedId && (
        <Animated.View 
          style={[
            styles.jumpButton,
            { 
              backgroundColor: theme.colors.primary,
              ...theme.shadows.md,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.jumpButtonContent}
            onPress={() => {
              const index = results.findIndex(r => r.id === selectedId);
              if (index >= 0) {
                flatListRef.current?.scrollToIndex({
                  index,
                  viewPosition: 0.5,
                  animated: true,
                });
              }
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-up" size={18} color="#fff" />
            <Text style={styles.jumpButtonText}>Jump to message</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    paddingTop: Platform.OS === 'ios' ? 50 : 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '500',
  },
  closeButton: {
    padding: 4,
  },
  listContent: {
    flexGrow: 1,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
  },
  messagePreview: {
    flex: 1,
    marginRight: 8,
  },
  senderName: {
    fontSize: 14,
    marginBottom: 2,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  longMessage: {
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
    marginRight: 8,
  },
  editedText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginRight: 8,
  },
  mediaIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaText: {
    fontSize: 11,
    marginLeft: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    opacity: 0.5,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.8,
  },
  loadingFooter: {
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  jumpButton: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    transform: [{ translateX: -100 }],
    width: 200,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  jumpButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jumpButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  highlightedText: {
    fontWeight: 'bold',
  },
});

export default React.memo(SearchResults);
