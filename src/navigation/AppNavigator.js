import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import MainTabs from './MainTabs';
import ChiChiTestScreen from '../screens/ChiChiTestScreen';
import ChatListScreen from '../screens/ChatListScreen';
import ChatRoomScreen from '../screens/ChatRoomScreen';
import VibePodRoomScreen from '../screens/VibePodRoomScreen';
import NexusBytesScreen from '../screens/NexusBytesScreen';
import NebulaZoneScreen from '../screens/NebulaZoneScreen';
import NexusPulseScreen from '../screens/NexusPulseScreen';
import VibeFlowScreen from '../screens/VibeFlowScreen';
import PulseFeedScreen from '../screens/PulseFeedScreen';
import PulsePostScreen from '../screens/PulsePostScreen';
import NexusPostScreen from '../screens/NexusPostScreen';
import XPAnalyticsScreen from '../screens/XPAnalyticsScreen';
import DualScrollHomeScreen from '../screens/DualScrollHomeScreen';
import NexusPulseCreateScreen from '../screens/NexusPulseCreateScreen';
import PulseFeedCreateScreen from '../screens/PulseFeedCreateScreen';
import NebulaZoeScreen from '../screens/NebulaZoeScreen';
import NotificationSettingsScreen from '../screens/settings/NotificationSettingsScreen';
import TestNotificationScreen from '../screens/TestNotificationScreen';
import SearchResultsScreen from '../screens/SearchResultsScreen';
import FavoritesScreen from '../screens/FavoritesScreen';

// Import components
import ChiChiStatusIndicator from '../components/ChiChiStatusIndicator';

const Stack = createStackNavigator();

const AppNavigator = () => {
  const navigation = useNavigation();
  return (
    <View style={{ flex: 1 }}>
      <Stack.Navigator 
        screenOptions={{
          headerStyle: {
            backgroundColor: '#1a1a2e',
            shadowColor: 'transparent',
            elevation: 0,
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontFamily: 'Inter-Bold',
          },
          headerBackTitleVisible: false,
          headerBackImage: ({ tintColor }) => (
            <Ionicons name="arrow-back" size={24} color={tintColor} style={{ marginLeft: 10 }} />
          ),
        }}
        initialRouteName="DualScrollHome"
      >
        <Stack.Screen 
          name="DualScrollHome" 
          component={DualScrollHomeScreen} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="NexusPulseCreate" 
          component={NexusPulseCreateScreen} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="PulseFeedCreate" 
          component={PulseFeedCreateScreen} 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="NebulaZoe" 
          component={NebulaZoeScreen} 
          options={{ 
            headerShown: false,
            animation: 'slide_from_right',
          }} 
        />
        <Stack.Screen 
          name="MainTabs" 
          component={MainTabs} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="XPAnalytics" 
          component={XPAnalyticsScreen} 
          options={{
            title: 'XP Analytics',
            headerShown: true,
            headerRight: () => (
              <Ionicons 
                name="stats-chart" 
                size={24} 
                color="#8a2be2" 
                style={{ marginRight: 15 }}
              />
            ),
          }}
        />  
        {/* Main App Screens */}
        <Stack.Screen 
          name="ChiChi Test" 
          component={ChiChiTestScreen}
          options={{
            title: 'Chi-Chi Test Panel',
          }}
        />
        
        <Stack.Screen 
          name="ChatList" 
          component={ChatListScreen} 
          options={{ title: 'Messages' }}
        />
        
        <Stack.Screen 
          name="ChatRoom" 
          component={ChatRoomScreen} 
          options={({ route }) => ({
            title: route.params?.title || 'Chat',
            headerBackTitleVisible: false,
          })}
        />
        
        <Stack.Screen 
          name="VibePodRoom" 
          component={VibePodRoomScreen} 
          options={{ title: 'Vibe Pod' }}
        />
        
        <Stack.Screen 
          name="NexusBytes" 
          component={NexusBytesScreen} 
          options={{ title: 'Nexus Bytes' }}
        />
        
        <Stack.Screen 
          name="NebulaZone" 
          component={NebulaZoneScreen} 
          options={{ title: 'Nebula Zone' }}
        />
        
        <Stack.Screen 
          name="NexusPulse" 
          component={NexusPulseScreen} 
          options={{ title: 'Nexus Pulse' }}
        />
        
        <Stack.Screen 
          name="VibeFlow" 
          component={VibeFlowScreen} 
          options={{ title: 'Vibe Flow' }}
        />
        
        <Stack.Screen 
          name="PulseFeed" 
          component={PulseFeedScreen} 
          options={{ title: 'Pulse Feed' }}
        />
        
        <Stack.Screen 
          name="PulsePost" 
          component={PulsePostScreen} 
          options={{ title: 'Post' }}
        />
        
        <Stack.Screen 
          name="NexusPost" 
          component={NexusPostScreen} 
          options={{ title: 'Post' }}
        />
        
        <Stack.Screen 
          name="NebulaZoe" 
          component={NebulaZoeScreen} 
          options={{ 
            title: 'Nebula Zoe',
            headerRight: () => (
              <View style={{ flexDirection: 'row', marginRight: 10 }}>
                <Ionicons 
                  name="notifications-outline" 
                  size={24} 
                  color="#fff" 
                  style={{ marginRight: 15 }}
                  onPress={() => navigation.navigate('NotificationSettings')}
                />
              </View>
            )
          }} 
        />
        
        <Stack.Screen 
          name="NotificationSettings" 
          component={NotificationSettingsScreen} 
          options={{ 
            title: 'Notification Settings',
            headerBackTitle: 'Back'
          }} 
        />
        <Stack.Screen 
          name="TestNotification" 
          component={TestNotificationScreen} 
          options={{ 
            title: 'Test Notifications',
            headerBackTitle: 'Back'
          }} 
        />
        <Stack.Screen 
          name="SearchResults" 
          component={SearchResultsScreen} 
          options={{ 
            title: 'Search Results',
            headerShown: false
          }} 
        />
        <Stack.Screen 
          name="Favorites" 
          component={FavoritesScreen} 
          options={{ 
            title: 'Saved Articles',
            headerShown: false
          }} 
        />
      </Stack.Navigator>
      
      {/* Global Components */}
      <ChiChiStatusIndicator 
        onPress={() => {
          // Navigate to Chi-Chi test screen when pressed
          navigation.navigate('ChiChi Test');
        }} 
      />
      
      <StatusBar style="light" />
    </View>
  );
};

export default AppNavigator;
