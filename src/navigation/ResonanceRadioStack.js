import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';

// Screens
import ResonanceRadioScreen from '../screens/ResonanceRadioScreen';
import MoodSelectionScreen from '../screens/MoodSelectionScreen';

const Stack = createStackNavigator();

const ResonanceRadioStack = ({ navigation, route }) => {
  // Hide tab bar on certain screens
  React.useLayoutEffect(() => {
    const routeName = getFocusedRouteNameFromRoute(route) || 'ResonanceRadio';
    
    if (routeName === 'MoodSelection') {
      navigation.setOptions({ tabBarVisible: false });
    } else {
      navigation.setOptions({ tabBarVisible: true });
    }
  }, [navigation, route]);

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: '#0f0c29' },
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
        name="ResonanceRadio" 
        component={ResonanceRadioScreen} 
        options={{
          title: 'Resonance Radio',
        }}
      />
      <Stack.Screen 
        name="MoodSelection" 
        component={MoodSelectionScreen}
        options={{
          title: 'Select Mood',
          headerShown: true,
          headerStyle: {
            backgroundColor: '#0f0c29',
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 0,
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontFamily: 'Inter-Bold',
            fontSize: 18,
          },
          headerBackTitle: 'Back',
          headerBackTitleStyle: {
            fontFamily: 'Inter-Regular',
          },
        }}
      />
    </Stack.Navigator>
  );
};

export default ResonanceRadioStack;
