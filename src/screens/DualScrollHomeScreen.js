import React, { useState, useRef, useCallback } from 'react';
import { 
  View, 
  StyleSheet, 
  Dimensions, 
  Animated, 
  Platform, 
  Text, 
  TouchableOpacity,
  TouchableWithoutFeedback
} from 'react-native';
import { PanGestureHandler, State, ScrollView } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

// Screen dimensions
const { width, height } = Dimensions.get('window');
const SCREEN_WIDTH = width;
const SCREEN_HEIGHT = height;

// Animation config
const ANIMATION_CONFIG = {
  spring: {
    friction: 50,
    tension: 100,
    useNativeDriver: true,
  },
  snapPoints: {
    horizontal: [0, -SCREEN_WIDTH, -SCREEN_WIDTH * 2],
    vertical: [0, -SCREEN_HEIGHT],
  },
};

const DualScrollHomeScreen = () => {
  const navigation = useNavigation();
  const [activeHorizontalIndex, setActiveHorizontalIndex] = useState(1);
  const [activeVerticalIndex, setActiveVerticalIndex] = useState(0);
  const [isHorizontalScrollEnabled, setIsHorizontalScrollEnabled] = useState(true);
  const [isVerticalScrollEnabled, setIsVerticalScrollEnabled] = useState(true);
  const [showCreateButtons, setShowCreateButtons] = useState(true);
  
  // Animation values
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  
  // Refs for scroll views
  const horizontalScrollViewRef = useRef();
  const verticalScrollViewRef = useRef();
  
  // Handle horizontal scroll state change
  const onHorizontalScrollStateChange = (event) => {
    if (event.nativeEvent.state === State.END) {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / SCREEN_WIDTH);
      setActiveHorizontalIndex(index);
      setIsVerticalScrollEnabled(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };
  
  // Handle vertical scroll state change
  const onVerticalScrollStateChange = (event) => {
    if (event.nativeEvent.state === State.END) {
      const offsetY = event.nativeEvent.contentOffset.y;
      const index = Math.round(offsetY / SCREEN_HEIGHT);
      setActiveVerticalIndex(index);
      setIsHorizontalScrollEnabled(true);
      setShowCreateButtons(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (event.nativeEvent.state === State.BEGAN) {
      // Hide create buttons when starting to scroll
      setShowCreateButtons(false);
    }
  };
  
  // Render horizontal screens (Vibe Flow)
  const renderHorizontalScreens = () => {
    return (
      <ScrollView
        ref={horizontalScrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setIsVerticalScrollEnabled(false)}
        onMomentumScrollEnd={onHorizontalScrollStateChange}
        scrollEventThrottle={16}
        scrollEnabled={isHorizontalScrollEnabled}
        style={styles.horizontalScrollView}
      >
        <View style={[styles.screen, styles.screen1]}>
          <Text style={styles.screenText}>Previous Vibe</Text>
        </View>
        <View style={[styles.screen, styles.screen2]}>
          <Text style={styles.screenText}>Current Vibe</Text>
        </View>
        <View style={[styles.screen, styles.screen3]}>
          <Text style={styles.screenText}>Next Vibe</Text>
        </View>
      </ScrollView>
    );
  };
  
  // Render vertical screens (Nexus Pulse + Pulse Feed)
  const renderVerticalScreens = () => {
    return (
      <ScrollView
        ref={verticalScrollViewRef}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => setIsHorizontalScrollEnabled(false)}
        onMomentumScrollEnd={onVerticalScrollStateChange}
        scrollEventThrottle={16}
        scrollEnabled={isVerticalScrollEnabled}
        style={styles.verticalScrollView}
      >
        <View style={[styles.screen, styles.screen4]}>
          <Text style={styles.screenText}>Nexus Pulse</Text>
        </View>
        <View style={[styles.screen, styles.screen5]}>
          <Text style={styles.screenText}>Pulse Feed</Text>
        </View>
      </ScrollView>
    );
  };
  
  // Render navigation indicators
  const renderIndicators = () => {
    return (
      <View style={styles.indicatorsContainer}>
        <View style={styles.horizontalIndicators}>
          {[0, 1, 2].map((i) => (
            <View 
              key={`h-${i}`} 
              style={[
                styles.indicatorDot, 
                activeHorizontalIndex === i && styles.activeIndicatorDot
              ]} 
            />
          ))}
        </View>
        <View style={styles.verticalIndicators}>
          {[0, 1].map((i) => (
            <View 
              key={`v-${i}`} 
              style={[
                styles.indicatorDot, 
                activeVerticalIndex === i && styles.activeIndicatorDot
              ]} 
            />
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.gradient}
      >
        {/* Main content area */}
        <View style={styles.contentContainer}>
          {renderHorizontalScreens()}
          {renderVerticalScreens()}
        </View>
        
        {/* Navigation indicators */}
        {renderIndicators()}
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>chiMMi</Text>
          <Ionicons 
            name="notifications-outline" 
            size={24} 
            color="white" 
            style={styles.headerIcon}
          />
        </View>

        {/* Create Post FABs */}
        {showCreateButtons && (
          <>
            {/* Nexus Pulse Create FAB */}
            <TouchableOpacity 
              style={[styles.fab, styles.nexusPulseFab]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate('NexusPulseCreate');
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={24} color="white" />
            </TouchableOpacity>

            {/* Pulse Feed Create FAB */}
            <TouchableOpacity 
              style={[styles.fab, styles.pulseFeedFab]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                navigation.navigate('PulseFeedCreate');
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="create" size={20} color="white" />
            </TouchableOpacity>
          </>
        )}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  gradient: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
  horizontalScrollView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  verticalScrollView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  screen: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screenText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  screen1: { backgroundColor: 'rgba(255, 99, 71, 0.7)' },
  screen2: { backgroundColor: 'rgba(75, 0, 130, 0.7)' },
  screen3: { backgroundColor: 'rgba(0, 191, 255, 0.7)' },
  screen4: { backgroundColor: 'rgba(50, 205, 50, 0.7)' },
  screen5: { backgroundColor: 'rgba(255, 215, 0, 0.7)' },
  indicatorsContainer: {
    position: 'absolute',
    right: 20,
    bottom: 100,
    flexDirection: 'row',
  },
  horizontalIndicators: {
    marginRight: 20,
    justifyContent: 'center',
  },
  verticalIndicators: {
    justifyContent: 'space-between',
  },
  indicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    marginVertical: 4,
  },
  activeIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
  },
  header: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 100,
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Inter-Bold',
  },
  headerIcon: {
    padding: 5,
  },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    zIndex: 1000,
  },
  nexusPulseFab: {
    right: 24,
    bottom: 100,
    backgroundColor: '#8a2be2',
  },
  pulseFeedFab: {
    right: 24,
    bottom: 24,
    backgroundColor: '#6a5acd',
  },
});

export default DualScrollHomeScreen;
