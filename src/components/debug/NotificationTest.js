import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Alert } from 'react-native';
import { testNotification } from '../../services/notifications/esportsNotifications';
import * as Haptics from 'expo-haptics';

const NotificationTest = () => {
  const handleTestNotification = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const success = await testNotification();
      if (success) {
        Alert.alert('Success', 'Test notification sent!');
      } else {
        Alert.alert('Info', 'No live matches found. Sent a test notification instead.');
      }
    } catch (error) {
      console.error('Error sending test notification:', error);
      Alert.alert('Error', 'Failed to send test notification. Check console for details.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notification Test</Text>
      <Text style={styles.subtitle}>Verify that notifications are working</Text>
      
      <TouchableOpacity 
        style={styles.button}
        onPress={handleTestNotification}
      >
        <Text style={styles.buttonText}>Send Test Notification</Text>
      </TouchableOpacity>
      
      <View style={styles.noteContainer}>
        <Text style={styles.noteTitle}>Note:</Text>
        <Text style={styles.noteText}>
          This will either send a notification for a live match (if available) or a test notification.
          Make sure notifications are enabled in your device settings.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: 'Inter-Bold',
  },
  subtitle: {
    fontSize: 16,
    color: '#a0a0c0',
    marginBottom: 32,
    textAlign: 'center',
    fontFamily: 'Inter-Regular',
  },
  button: {
    backgroundColor: '#8a2be2',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#8a2be2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
  noteContainer: {
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: '#8a2be2',
    padding: 16,
    borderRadius: 8,
  },
  noteTitle: {
    color: '#8a2be2',
    fontWeight: 'bold',
    marginBottom: 8,
    fontFamily: 'Inter-Bold',
  },
  noteText: {
    color: '#c0c0e0',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'Inter-Regular',
  },
});

export default NotificationTest;
