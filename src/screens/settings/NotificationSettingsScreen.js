import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Switch, Text, ScrollView } from 'react-native';
import { useTheme } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { 
  getNotificationPreferences, 
  updateNotificationPreferences,
  NOTIFICATION_CATEGORIES,
} from '../../services/notifications/esportsNotifications';

const NotificationSettingsScreen = () => {
  const { colors } = useTheme();
  const [preferences, setPreferences] = useState({
    enabled: true,
    liveMatches: true,
    upcomingMatches: true,
    matchReminders: true,
    newsUpdates: true,
    sound: true,
    vibration: true,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load preferences when component mounts
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const prefs = await getNotificationPreferences();
        setPreferences(prefs);
      } catch (error) {
        console.error('Error loading notification preferences:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadPreferences();
  }, []);

  // Handle toggle switch
  const handleToggle = async (key) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Special case for master toggle
      if (key === 'enabled') {
        const newValue = !preferences.enabled;
        const updatedPrefs = { ...preferences, enabled: newValue };
        
        // If turning off, disable all notifications
        if (!newValue) {
          Object.keys(preferences).forEach(k => {
            if (k !== 'enabled') updatedPrefs[k] = false;
          });
        } else {
          // If turning on, enable common defaults
          updatedPrefs.liveMatches = true;
          updatedPrefs.sound = true;
          updatedPrefs.vibration = true;
        }
        
        setPreferences(updatedPrefs);
        await updateNotificationPreferences(updatedPrefs);
      } else {
        // Toggle individual setting
        const newValue = !preferences[key];
        const updatedPrefs = { 
          ...preferences, 
          [key]: newValue,
          // Ensure master toggle is on if any notification type is enabled
          enabled: newValue || Object.keys(preferences)
            .filter(k => k !== 'enabled' && k !== key)
            .some(k => preferences[k])
        };
        
        setPreferences(updatedPrefs);
        await updateNotificationPreferences(updatedPrefs);
      }
    } catch (error) {
      console.error('Error updating notification preferences:', error);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading notification settings...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          Notification Settings
        </Text>
        <Text style={[styles.sectionDescription, { color: colors.text }]}>
          Customize which notifications you receive from Nebula Zoe
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Enable Notifications
            </Text>
            <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
              Master toggle for all Nebula Zoe notifications
            </Text>
          </View>
          <Switch
            value={preferences.enabled}
            onValueChange={() => handleToggle('enabled')}
            trackColor={{ false: '#767577', true: '#8a2be2' }}
            thumbColor={preferences.enabled ? '#fff' : '#f4f3f4'}
          />
        </View>
      </View>

      {preferences.enabled && (
        <>
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.primary }]}>
              Match Notifications
            </Text>
            
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Live Matches
                </Text>
                <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
                  Notify when matches you follow go live
                </Text>
              </View>
              <Switch
                value={preferences.liveMatches}
                onValueChange={() => handleToggle('liveMatches')}
                trackColor={{ false: '#767577', true: '#8a2be2' }}
                thumbColor={preferences.liveMatches ? '#fff' : '#f4f3f4'}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Upcoming Matches
                </Text>
                <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
                  Reminders before matches you follow start
                </Text>
              </View>
              <Switch
                value={preferences.upcomingMatches}
                onValueChange={() => handleToggle('upcomingMatches')}
                trackColor={{ false: '#767577', true: '#8a2be2' }}
                thumbColor={preferences.upcomingMatches ? '#fff' : '#f4f3f4'}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Match Reminders
                </Text>
                <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
                  Important match updates and alerts
                </Text>
              </View>
              <Switch
                value={preferences.matchReminders}
                onValueChange={() => handleToggle('matchReminders')}
                trackColor={{ false: '#767577', true: '#8a2be2' }}
                thumbColor={preferences.matchReminders ? '#fff' : '#f4f3f4'}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.primary }]}>
              Other Notifications
            </Text>
            
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  News & Updates
                </Text>
                <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
                  Get the latest esports news and updates
                </Text>
              </View>
              <Switch
                value={preferences.newsUpdates}
                onValueChange={() => handleToggle('newsUpdates')}
                trackColor={{ false: '#767577', true: '#8a2be2' }}
                thumbColor={preferences.newsUpdates ? '#fff' : '#f4f3f4'}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.primary }]}>
              Notification Preferences
            </Text>
            
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Sound
                </Text>
                <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
                  Play sound with notifications
                </Text>
              </View>
              <Switch
                value={preferences.sound}
                onValueChange={() => handleToggle('sound')}
                trackColor={{ false: '#767577', true: '#8a2be2' }}
                thumbColor={preferences.sound ? '#fff' : '#f4f3f4'}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Vibration
                </Text>
                <Text style={[styles.settingDescription, { color: colors.text + '99' }]}>
                  Vibrate device for notifications
                </Text>
              </View>
              <Switch
                value={preferences.vibration}
                onValueChange={() => handleToggle('vibration')}
                trackColor={{ false: '#767577', true: '#8a2be2' }}
                thumbColor={preferences.vibration ? '#fff' : '#f4f3f4'}
              />
            </View>
          </View>
        </>
      )}

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.text + '80' }]}>
          Notifications help you stay updated with your favorite esports events.
          You can change these settings anytime.
        </Text>
      </View>
    </ScrollView>
  );
};

export default NotificationSettingsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
    backgroundColor: 'rgba(138, 43, 226, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.1)',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
    fontFamily: 'Inter-Bold',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
    fontFamily: 'Inter-Regular',
    opacity: 0.8,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
    fontFamily: 'Inter-Medium',
  },
  settingDescription: {
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    opacity: 0.7,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 24,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  footer: {
    marginTop: 16,
    paddingHorizontal: 8,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: 'Inter-Italic',
    lineHeight: 16,
  },
});

export default NotificationSettingsScreen;
