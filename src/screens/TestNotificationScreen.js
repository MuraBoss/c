import React from 'react';
import { View, StyleSheet, Button, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';

const TestNotificationScreen = () => {
  const sendTestNotification = async () => {
    try {
      // Request permissions if not already granted
      const { status } = await Notifications.requestPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please enable notifications in your device settings to receive test notifications.');
        return;
      }

      // Send a test notification
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Test Notification',
          body: 'This is a test notification from ChiMMi!',
          data: { test: 'test-data' },
        },
        trigger: null, // Send immediately
      });

      // Provide haptic feedback
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      Alert.alert('Success', 'Test notification sent successfully!');
    } catch (error) {
      console.error('Error sending test notification:', error);
      Alert.alert('Error', 'Failed to send test notification. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Button 
        title="Send Test Notification" 
        onPress={sendTestNotification}
        color="#8a2be2"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
});

export default TestNotificationScreen;
