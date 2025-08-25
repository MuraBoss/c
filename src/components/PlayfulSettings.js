import React, { useState, useEffect } from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { usePlayful } from '../contexts/PlayfulContext';
import { Ionicons } from '@expo/vector-icons';

const PlayfulSettings = () => {
  const { isEnabled, togglePlayfulMode } = usePlayful();
  const [isLoading, setIsLoading] = useState(false);

  const handleToggle = async (value) => {
    try {
      setIsLoading(true);
      await togglePlayfulMode(value);
    } catch (error) {
      console.error('Error updating playful mode:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.settingRow}>
        <View style={styles.settingInfo}>
          <Ionicons name="happy-outline" size={24} color="#8A2BE2" style={styles.icon} />
          <View>
            <Text style={styles.settingTitle}>Playful Mode</Text>
            <Text style={styles.settingDescription}>
              {isEnabled 
                ? 'Chi-Chi will playfully tease and interact with you' 
                : 'Chi-Chi will be more straightforward'}
            </Text>
          </View>
        </View>
        <Switch
          value={isEnabled}
          onValueChange={handleToggle}
          disabled={isLoading}
          trackColor={{ false: '#767577', true: '#8A2BE2' }}
          thumbColor={isEnabled ? '#f5dd4b' : '#f4f3f4'}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E1E2E',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  icon: {
    marginRight: 12,
  },
  settingTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  settingDescription: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
});

export default PlayfulSettings;
