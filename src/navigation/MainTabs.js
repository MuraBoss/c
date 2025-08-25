import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Import screens
import ProfileScreen from '../screens/ProfileScreen';
import GemsScreen from '../screens/GemsScreen';
import ChiChatScreen from '../screens/ChiChatScreen';
import ResonanceRadioStack from './ResonanceRadioStack';
import VibePodsScreen from '../screens/VibePodsScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import EsportsNavigator from './EsportsNavigator';
import NexusBytesNavigator from './NexusBytesNavigator';
import NewsScreen from '../screens/NewsScreen';

const Tab = createBottomTabNavigator();

// Custom tab bar with neon glow effect
const CustomTabBar = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.tabBarContainer}>
      <LinearGradient
        colors={['rgba(30, 30, 60, 0.8)', 'rgba(45, 40, 80, 0.9)']}
        style={styles.tabBar}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const iconName = options.tabBarIcon || 'help-outline';
          const iconSize = 24;
          const iconColor = isFocused ? '#8a2be2' : '#a0a0a0';

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              style={styles.tabButton}
            >
              {typeof iconName === 'string' ? (
                <Ionicons name={iconName} size={iconSize} color={iconColor} />
              ) : (
                iconName({ color: iconColor, size: iconSize, focused: isFocused })
              )}
              <Text style={[styles.tabLabel, { color: iconColor }]}>
                {options.tabBarLabel || route.name}
              </Text>
              {isFocused && <View style={styles.activeTabIndicator} />}
            </TouchableOpacity>
          );
        })}
      </LinearGradient>
    </View>
  );
};

const MainTabs = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="ChiChat"
    >
      <Tab.Screen 
        name="ChiChat" 
        component={ChiChatScreen} 
        options={{
          tabBarLabel: 'Chi-Chi',
          tabBarIcon: ({ focused }) => (
            <Ionicons 
              name="chatbubbles" 
              size={24} 
              color={focused ? '#9F7AEA' : '#888'}
            />
          ),
        }}
      />
      <Tab.Screen 
        name="ResonanceRadio" 
        component={ResonanceRadioStack} 
        options={{
          tabBarLabel: 'Radio',
          tabBarIcon: ({ focused }) => (
            <Ionicons 
              name="radio" 
              size={24} 
              color={focused ? '#9F7AEA' : '#888'}
            />
          ),
        }}
      />
      <Tab.Screen 
        name="VibePods" 
        component={VibePodsScreen}
        options={{
          tabBarIcon: 'people',
          tabBarLabel: 'Pods'
        }}
      />
      <Tab.Screen 
        name="Leaderboard" 
        component={LeaderboardScreen}
        options={{
          tabBarIcon: 'trophy',
          tabBarLabel: 'Rankings'
        }}
      />
      <Tab.Screen
        name="News"
        component={NewsScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <Ionicons 
              name="newspaper-outline" 
              size={24} 
              color={focused ? '#8a2be2' : '#a0a0a0'} 
            />
          ),
          tabBarLabel: 'News',
        }}
      />
      <Tab.Screen
        name="NexusBytes"
        component={NexusBytesNavigator}
        options={{
          tabBarIcon: ({ focused }) => (
            <Ionicons 
              name="compass-outline" 
              size={24} 
              color={focused ? '#8a2be2' : '#a0a0a0'} 
            />
          ),
          tabBarLabel: 'Explore',
        }}
      />
      <Tab.Screen 
        name="ChiChat" 
        component={ChiChatScreen}
        options={{
          tabBarIcon: 'chatbubbles',
          tabBarLabel: 'Chat'
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          tabBarIcon: 'person',
          tabBarLabel: 'Profile'
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          tabBarIcon: 'person',
          tabBarLabel: 'Profile'
        }}
      />  
      <Tab.Screen 
        name="Resonance Radio" 
        component={ResonanceRadioScreen}
        options={{
          tabBarIcon: 'radio-outline',
          tabBarLabel: 'Radio'
        }}
      />
      {__DEV__ && (
        <Tab.Screen 
          name="ChiChi Test" 
          component={ChiChiTestScreen}
          options={{
            tabBarIcon: 'bug-outline',
            tabBarLabel: 'Test'
          }}
        />
      )}
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: 'transparent',
    paddingBottom: 10,
  },
  tabBar: {
    flex: 1,
    flexDirection: 'row',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  tabButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F0F1A',
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 4,
    fontFamily: 'Inter-Medium',
  },
  activeTabIndicator: {
    position: 'absolute',
    top: 0,
    height: 3,
    width: 20,
    backgroundColor: '#8a2be2',
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
});

export default MainTabs;
