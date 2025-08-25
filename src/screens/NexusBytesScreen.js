import React, { useState, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions, 
  SafeAreaView,
  StatusBar,
  Platform,
  TextInput,
  Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

// Components
import NexusBytesFeedEnhanced from '../components/nexus/NexusBytesFeedEnhanced';

// Utils
import { getStatusBarHeight } from 'react-native-status-bar-height';

const { width } = Dimensions.get('window');

// Categories for the tab bar
const CATEGORIES = [
  { id: 'all', name: 'All', icon: 'globe' },
  { id: 'Asia', name: 'Asia', icon: 'earth' },
  { id: 'Anime', name: 'Anime', icon: 'game-controller' },
  { id: 'Western', name: 'Western', icon: 'film' },
];

const NexusBytesScreen = ({ navigation }) => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBookmarks, setShowBookmarks] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const searchInputRef = useRef(null);
  
  // Set navigation options
  useFocusEffect(
    useCallback(() => {
      // Set status bar style when screen is focused
      StatusBar.setBarStyle('light-content');
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor('#1A1A2E');
      }
      
      return () => {
        // Reset status bar style when screen is unfocused
        StatusBar.setBarStyle('dark-content');
      };
    }, [])
  );
  
  // Handle search
  const handleSearch = (query) => {
    setSearchQuery(query);
    setActiveCategory('all'); // Reset category when searching
  };
  
  // Toggle bookmarks view
  const toggleBookmarks = () => {
    setShowBookmarks(!showBookmarks);
    if (!showBookmarks) {
      setActiveCategory('all');
      setSearchQuery('');
    }
  };
  
  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.blur();
  };
  
  // Render category tab
  const renderCategoryTab = (category) => {
    const isActive = activeCategory === category.id && !searchQuery && !showBookmarks;
    
    return (
      <TouchableOpacity
        key={category.id}
        style={[styles.tab, isActive && styles.activeTab]}
        onPress={() => {
          setActiveCategory(category.id);
          setSearchQuery('');
          setShowBookmarks(false);
        }}
        activeOpacity={0.7}
      >
        <Ionicons 
          name={category.icon} 
          size={20} 
          color={isActive ? '#8A2BE2' : '#8A8A8A'} 
          style={styles.tabIcon} 
        />
        <Text style={[styles.tabText, isActive && styles.activeTabText]}>
          {category.name}
        </Text>
        {isActive && <View style={styles.tabIndicator} />}
      </TouchableOpacity>
    );
  };

  // Header scroll animation
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 50],
    outputRange: [0, -50],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#0F0F1A', '#1A1A2E']}
        style={styles.background}
      >
        {/* Animated Header */}
        <Animated.View style={[
          styles.headerContainer,
          { transform: [{ translateY: headerTranslateY }] }
        ]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>📰 Nexus Bytes</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={[styles.headerButton, showBookmarks && styles.activeHeaderButton]}
                onPress={toggleBookmarks}
              >
                <Ionicons 
                  name={showBookmarks ? 'bookmark' : 'bookmark-outline'} 
                  size={24} 
                  color={showBookmarks ? '#8A2BE2' : '#8A8A8A'} 
                />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={() => navigation.navigate('NexusBytesSearch')}
              >
                <Ionicons name="search" size={24} color="#8A8A8A" />
              </TouchableOpacity>
            </View>
          </View>
          
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#8A8A8A" style={styles.searchIcon} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Search Nexus Bytes..."
              placeholderTextColor="#6A6A8A"
              value={searchQuery}
              onChangeText={handleSearch}
              onFocus={() => setShowBookmarks(false)}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <Ionicons name="close-circle" size={18} color="#8A8A8A" />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Category Tabs */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsContainer}
          >
            {CATEGORIES.map(renderCategoryTab)}
          </ScrollView>
        </Animated.View>
        
        {/* Feed */}
        <NexusBytesFeedEnhanced 
          activeCategory={activeCategory === 'all' ? undefined : activeCategory}
          searchQuery={searchQuery}
          showBookmarks={showBookmarks}
        />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  background: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: '#1A1A2E',
    paddingBottom: 8,
    zIndex: 100,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFF',
    fontFamily: 'Inter-Bold',
    letterSpacing: 0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  activeHeaderButton: {
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 12,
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
    fontFamily: 'Inter-Medium',
    paddingVertical: 0,
    height: '100%',
  },
  clearButton: {
    padding: 4,
  },
  tabsContainer: {
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  activeTab: {
    backgroundColor: 'rgba(138, 43, 226, 0.15)',
  },
  tabIcon: {
    marginRight: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8A8A8A',
    fontFamily: 'Inter-SemiBold',
  },
  activeTabText: {
    color: '#8A2BE2',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: -2,
    left: '50%',
    transform: [{ translateX: -12 }],
    width: 24,
    height: 3,
    backgroundColor: '#8A2BE2',
    borderRadius: 3,
  },
});

export default NexusBytesScreen;
