import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Screens
import NexusBytesScreen from '../screens/NexusBytesScreen';
import NexusBytesDetailScreen from '../screens/NexusBytesDetailScreen';
import NexusBytesSearchScreen from '../screens/NexusBytesSearchScreen';
import ArticleDetailScreen from '../screens/ArticleDetailScreen';
import NewsScreen from '../screens/NewsScreen';
import NewsDetailScreen from '../screens/NewsDetailScreen';

const Stack = createStackNavigator();

const NexusBytesNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: '#0F0F1A' },
        cardOverlayEnabled: true,
        cardStyleInterpolator: ({ current: { progress } }) => ({
          cardStyle: {
            opacity: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1],
            }),
          },
          overlayStyle: {
            opacity: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.5],
              extrapolate: 'clamp',
            }),
          },
        }),
      }}
    >
      <Stack.Screen 
        name="NexusBytesHome" 
        component={NexusBytesScreen} 
      />
      <Stack.Screen 
        name="NexusBytesDetail" 
        component={NexusBytesDetailScreen} 
        options={{
          presentation: 'modal',
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen 
        name="NexusBytesSearch" 
        component={NexusBytesSearchScreen} 
        options={{
          presentation: 'modal',
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen 
        name="ArticleDetail" 
        component={ArticleDetailScreen} 
        options={{
          headerShown: true,
          headerStyle: {
            backgroundColor: '#0F0F1A',
            shadowColor: 'transparent',
          },
          headerTintColor: '#fff',
          headerTitle: '',
        }}
      />
      <Stack.Screen 
        name="News" 
        component={NewsScreen} 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="NewsDetail" 
        component={NewsDetailScreen} 
        options={{
          headerShown: false,
          presentation: 'modal',
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
    </Stack.Navigator>
  );
};

export default NexusBytesNavigator;
