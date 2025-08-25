import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Ionicons } from '@expo/vector-icons';

// Screens
import ChatListScreen from '../components/chat/ChatListScreen';
import ChatScreen from '../components/chat/ChatScreen';
import NewChatScreen from '../components/chat/NewChatScreen';
import GroupInfoScreen from '../components/chat/GroupInfoScreen';

const Stack = createStackNavigator();
const Tab = createMaterialTopTabNavigator();

// Main Chat Stack
const ChatStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: {
        backgroundColor: '#0f172a',
        shadowColor: 'transparent',
        elevation: 0,
      },
      headerTintColor: '#fff',
      headerTitleStyle: {
        fontWeight: 'bold',
      },
      cardStyle: { backgroundColor: '#0f172a' },
    }}
  >
    <Stack.Screen 
      name="ChatList" 
      component={ChatListScreen} 
      options={{ title: 'Messages' }}
    />
    <Stack.Screen 
      name="Chat" 
      component={ChatScreen} 
      options={({ route }) => ({
        title: route.params?.title || 'Chat',
        headerBackTitleVisible: false,
      })}
    />
    <Stack.Screen 
      name="NewChat" 
      component={NewChatScreen} 
      options={{ 
        title: 'New Chat',
        presentation: 'modal',
      }}
    />
    <Stack.Screen 
      name="GroupInfo" 
      component={GroupInfoScreen} 
      options={{ 
        title: 'Group Info',
        presentation: 'modal',
      }}
    />
  </Stack.Navigator>
);

// Main Tab Navigator
export default function ChatNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color }) => {
          let iconName;
          
          if (route.name === 'Chats') {
            iconName = 'chatbubbles';
          } else if (route.name === 'World') {
            iconName = 'earth';
          } else if (route.name === 'ChiChi') {
            iconName = 'chatbubble-ellipses';
          }
          
          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarActiveTintColor: '#8a2be2',
        tabBarInactiveTintColor: '#6b7280',
        tabBarStyle: {
          backgroundColor: '#0f172a',
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarIndicatorStyle: {
          backgroundColor: '#8a2be2',
        },
        tabBarLabelStyle: {
          textTransform: 'none',
          fontSize: 12,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen 
        name="Chats" 
        component={ChatStack} 
        options={{
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="ChiChi" 
        component={ChatStack} 
        initialParams={{ initialScreen: 'ChiChiChat' }}
        options={{
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="World" 
        component={ChatStack} 
        initialParams={{ initialScreen: 'WorldChat' }}
        options={{
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
}
