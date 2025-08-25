import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const XPProgressBar = ({ progress = 0, level = 1, showLevel = true, compact = false }) => {
  const progressPercent = Math.min(100, Math.max(0, progress));
  const progressWidth = (width - (compact ? 80 : 120)) * (progressPercent / 100);

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      {showLevel && (
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>Lv. {level}</Text>
        </View>
      )}
      
      <View style={[styles.progressBar, compact && styles.compactProgressBar]}>
        <LinearGradient
          colors={['#FFD700', '#FFA500']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.progressFill, { width: progressWidth }]}
        >
          {!compact && (
            <View style={styles.sparkle}>
              <MaterialIcons name="star" size={16} color="#FFF" />
            </View>
          )}
        </LinearGradient>
      </View>
      
      {!compact && (
        <Text style={styles.progressText}>
          {Math.round(progress)}%
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  compactContainer: {
    paddingVertical: 4,
  },
  levelBadge: {
    backgroundColor: '#4A148C',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  progressBar: {
    flex: 1,
    height: 16,
    backgroundColor: '#2D2D3A',
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  compactProgressBar: {
    height: 12,
    borderRadius: 6,
  },
  progressFill: {
    height: '100%',
    borderRadius: 8,
    position: 'relative',
  },
  progressText: {
    marginLeft: 8,
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    minWidth: 40,
  },
  sparkle: {
    position: 'absolute',
    right: -8,
    top: '50%',
    transform: [{ translateY: -8 }],
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 8,
    padding: 2,
  },
});

export default XPProgressBar;
