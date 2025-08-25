import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Screens
import EsportsScreen from '../screens/EsportsScreen';
import EsportsDetailScreen from '../screens/EsportsDetailScreen';
import EsportsSearchScreen from '../screens/EsportsSearchScreen';

const Stack = createStackNavigator();

const screenOptions = {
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
};

const EsportsNavigator = () => {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen 
        name="EsportsHome" 
        component={EsportsScreen} 
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="EsportsDetail" 
        component={EsportsDetailScreen} 
        options={{
          headerShown: false,
          presentation: 'card',
          cardOverlayEnabled: true,
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen 
        name="EsportsSearch" 
        component={EsportsSearchScreen}
        options={{
          headerShown: false,
          presentation: 'modal',
          cardStyle: { backgroundColor: 'transparent' },
        }}
      />
    </Stack.Navigator>
  );
};

export default EsportsNavigator;
