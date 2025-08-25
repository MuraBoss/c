import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useTheme } from '../contexts/ThemeContext';
import CallScreen from '../screens/CallScreen';
import GroupCallScreen from '../screens/GroupCallScreen';

const Stack = createStackNavigator();

const CallNavigator = () => {
  const { colors } = useTheme();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
          shadowColor: 'transparent',
          elevation: 0,
        },
        headerTintColor: colors.text,
        headerBackTitle: 'Back',
        headerBackTitleVisible: true,
      }}
    >
      <Stack.Screen 
        name="Call" 
        component={CallScreen} 
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen 
        name="GroupCall" 
        component={GroupCallScreen} 
        options={{
          title: 'Group Call',
          headerShown: true,
          headerLeft: null,
          gestureEnabled: false,
        }}
      />
    </Stack.Navigator>
  );
};

export default CallNavigator;
