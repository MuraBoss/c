import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Animated, 
  Easing, 
  TouchableOpacity, 
  Platform, 
  Vibration 
} from 'react-native';
import { doc, onSnapshot, collection, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../config/firebase';
import XPGainNotification from './XPGainNotification';
import * as Haptics from 'expo-haptics';

const XPBar = ({ uid, themeColors, style, showLevel = true, compact = false }) => {
  const [xpData, setXpData] = useState({
    level: 1,
    xp: 0,
    xpToNextLevel: 100,
    progress: 0,
    totalXPEarned: 0
  });
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [recentGains, setRecentGains] = useState([]);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const prevLevelRef = useRef(1);
  const gainTimeoutRef = useRef(null);

  // Format XP for display (e.g., 1.5K, 2.3M)
  const formatXP = (xp) => {
    if (xp >= 1000000) return `${(xp / 1000000).toFixed(1)}M`;
    if (xp >= 1000) return `${(xp / 1000).toFixed(1)}K`;
    return xp.toString();
  };

  useEffect(() => {
    const userRef = doc(db, 'users', uid);
    const unsubscribe = onSnapshot(userRef, (doc) => {
      if (!doc.exists()) return;

      const data = doc.data();
      const newLevel = data.level || 1;
      const newXP = data.xp || 0;
      const newXPToNext = data.xpToNextLevel || 100;
      const newTotalXP = data.totalXPEarned || 0;
      
      // Calculate progress
      const xpForCurrentLevel = newLevel > 1 ? calculateXPForLevel(newLevel - 1) : 0;
      const xpInCurrentLevel = newXP - xpForCurrentLevel;
      const xpNeededForNextLevel = newXPToNext - xpForCurrentLevel;
      const progress = Math.min(1, xpInCurrentLevel / xpNeededForNextLevel);

      // Check for level up
      if (newLevel > prevLevelRef.current) {
        triggerLevelUp(newLevel);
      }
      prevLevelRef.current = newLevel;

      // Animate progress bar
      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();

      // Update state
      setXpData({
        level: newLevel,
        xp: newXP,
        xpToNextLevel: newXPToNext,
        progress,
        totalXPEarned: newTotalXP
      });
    });

    // Listen for XP gain events
    const xpLogsQuery = query(
      collection(db, `users/${uid}/xpLogs`),
      orderBy('timestamp', 'desc'),
      limit(5)
    );

    const unsubscribeLogs = onSnapshot(xpLogsQuery, (snapshot) => {
      const gains = [];
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          gains.push({
            id: change.doc.id,
            type: data.type,
            amount: data.amount,
            timestamp: data.timestamp?.toDate() || new Date()
          });
        }
      });

      if (gains.length > 0) {
        setRecentGains(prev => [...gains, ...prev].slice(0, 3));
        
        // Clear previous timeout
        if (gainTimeoutRef.current) {
          clearTimeout(gainTimeoutRef.current);
        }
        
        // Auto-clear notifications after 5 seconds
        gainTimeoutRef.current = setTimeout(() => {
          setRecentGains([]);
        }, 5000);
      }
    });

    return () => {
      unsubscribe();
      unsubscribeLogs();
      if (gainTimeoutRef.current) {
        clearTimeout(gainTimeoutRef.current);
      }
    };
  }, [uid]);

  const triggerLevelUp = (newLevel) => {
    setShowLevelUp(true);
    // Haptic feedback for level up
    if (Platform.OS === 'ios') {
      const impactHeavy = new Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      Vibration.vibrate([0, 50, 100, 50]);
    }
    
    setTimeout(() => setShowLevelUp(false), 3000);
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  // Calculate XP to next level
  const xpForCurrentLevel = xpData.level > 1 ? calculateXPForLevel(xpData.level - 1) : 0;
  const currentLevelXP = xpData.xp - xpForCurrentLevel;
  const xpNeededForNextLevel = xpData.xpToNextLevel - xpForCurrentLevel;

  const renderRecentGains = () => (
    <View style={styles.gainsContainer}>
      {recentGains.map((gain, index) => (
        <XPGainNotification
          key={`${gain.id}_${index}`}
          amount={gain.amount}
          type={gain.type}
          style={styles.gainNotification}
        />
      ))}
    </View>
  );

  if (compact) {
    return (
      <TouchableOpacity 
        style={[styles.compactContainer, style]}
        activeOpacity={0.8}
        onPress={() => {/* Navigate to full profile */}}
      >
        <View style={styles.compactLevelBadge}>
          <Text style={styles.compactLevelText}>{xpData.level}</Text>
        </View>
        <View style={styles.compactProgressContainer}>
          <View style={styles.compactProgressBackground} />
          <Animated.View 
            style={[
              styles.compactProgressFill,
              { 
                width: progressWidth,
                backgroundColor: themeColors?.primary || '#8B5CF6',
              }
            ]} 
          />
        </View>
        {showLevelUp && (
          <View style={styles.compactLevelUpBadge}>
            <Text style={styles.compactLevelUpText}>↑{xpData.level}</Text>
          </View>
        )}
        {recentGains.length > 0 && renderRecentGains()}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {showLevelUp && (
        <View style={[styles.levelUpContainer, { backgroundColor: themeColors?.background || '#1A1A2E' }]}>
          <Text style={[styles.levelUpText, { color: themeColors?.primary || '#6C5CE7' }]}>
            🎉 Level Up! {xpData.level - 1} → {xpData.level} 🎉
          </Text>
        </View>
      )}
      
      <View style={styles.xpInfo}>
        <View>
          <Text style={styles.levelText}>Level {xpData.level}</Text>
          <Text style={styles.xpText}>
            {formatXP(currentLevelXP)} / {formatXP(xpNeededForNextLevel)} XP
          </Text>
        </View>
        <View style={styles.levelBadge}>
          <Ionicons name="star" size={14} color="#FFD700" />
          <Text style={styles.levelBadgeText}>{xpData.level}</Text>
        </View>
      </View>
      <View style={styles.progressBar}>
        <Animated.View 
          style={[
            styles.progressFill, 
            { 
              width: progressWidth,
              backgroundColor: themeColors?.primary || '#8B5CF6',
              shadowColor: themeColors?.primary || '#8B5CF6',
            }
          ]} 
        />
      </View>
      {recentGains.length > 0 && renderRecentGains()}
    </View>
  );
};

// Helper function to calculate XP for level
const calculateXPForLevel = (level) => Math.floor(100 * Math.pow(level, 1.5));

const styles = StyleSheet.create({
  container: {
    width: '100%',
    padding: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 8,
  },
  xpInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  xpText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 6,
    fontFamily: 'Inter-Regular',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  levelBadge: {
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    marginLeft: 4,
  },
  progressBar: {
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
    marginTop: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
    paddingVertical: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#8B5CF6',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 4,
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  compactLevelBadge: {
    backgroundColor: 'rgba(108, 92, 231, 0.2)',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  compactLevelText: {
    color: '#6C5CE7',
    fontWeight: 'bold',
    fontSize: 12,
  },
  compactProgressContainer: {
    height: 6,
    width: 60,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  compactProgressBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  compactProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  compactLevelUpBadge: {
    position: 'absolute',
    right: 6,
    backgroundColor: '#6C5CE7',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  compactLevelUpText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  gainsContainer: {
    position: 'absolute',
    right: 10,
    top: -5,
    zIndex: 20,
  },
  gainNotification: {
    marginBottom: 4,
  },
  levelUpContainer: {
    position: 'absolute',
    top: -30,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 8,
    borderRadius: 20,
    alignItems: 'center',
    zIndex: 10,
    elevation: 5,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(108, 92, 231, 0.5)',
  },
  levelUpText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  levelText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
    fontFamily: 'Inter-Medium',
  },
});

export default React.memo(XPBar);
