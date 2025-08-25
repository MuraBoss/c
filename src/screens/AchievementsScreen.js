import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../contexts/AuthContext';
import { XPContext } from '../contexts/XPContext';
import { ACHIEVEMENTS, ACHIEVEMENT_CATEGORIES } from '../data/achievements';
import { MaterialIcons } from '@expo/vector-icons';

const AchievementCard = ({ achievement, unlocked, progress }) => {
  const isUnlocked = unlocked || (progress && progress >= 1);
  const progressPercent = Math.min(100, Math.round((progress || 0) * 100));

  return (
    <View style={[styles.achievementCard, !isUnlocked && styles.lockedAchievement]}>
      <View style={styles.achievementIcon}>
        <Text style={styles.achievementEmoji}>
          {achievement.emoji || '🏆'}
        </Text>
      </View>
      
      <View style={styles.achievementContent}>
        <Text style={styles.achievementTitle}>
          {achievement.title}
          {isUnlocked && (
            <MaterialIcons name="verified" size={16} color="#4CAF50" style={styles.verifiedIcon} />
          )}
        </Text>
        <Text style={styles.achievementDesc}>
          {achievement.description}
        </Text>
        
        {!isUnlocked && progress !== undefined && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${progressPercent}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>{progressPercent}%</Text>
          </View>
        )}
        
        <View style={styles.rewardBadge}>
          <Text style={styles.rewardText}>+{achievement.xpReward} XP</Text>
        </View>
      </View>
      
      {isUnlocked && (
        <View style={styles.unlockedBadge}>
          <MaterialIcons name="lock-open" size={16} color="#fff" />
        </View>
      )}
    </View>
  );
};

const AchievementsScreen = () => {
  const { user } = useAuth();
  const { xpData } = useContext(XPContext);
  const [activeCategory, setActiveCategory] = useState('all');
  const [achievements, setAchievements] = useState([]);

  useEffect(() => {
    if (!xpData) return;
    
    const unlockedAchievements = xpData.unlockedAchievements || [];
    
    const achievementsWithProgress = Object.values(ACHIEVEMENTS).map(ach => {
      const isUnlocked = unlockedAchievements.includes(ach.id);
      let progress = 0;
      
      if (!isUnlocked) {
        // Calculate progress based on achievement type
        switch(ach.type) {
          case ACHIEVEMENT_CATEGORIES.SOCIAL:
            progress = Math.min(1, (xpData.messagesSent || 0) / ach.target);
            break;
          case ACHIEVEMENT_CATEGORIES.LEVEL:
            progress = Math.min(1, (xpData.level || 0) / ach.target);
            break;
          case ACHIEVEMENT_CATEGORIES.STREAK:
            progress = Math.min(1, (xpData.dailyStreak || 0) / ach.target);
            break;
          case ACHIEVEMENT_CATEGORIES.XP:
            progress = Math.min(1, (xpData.totalXp || 0) / ach.target);
            break;
          default:
            progress = 0;
        }
      }
      
      return {
        ...ach,
        unlocked: isUnlocked,
        progress: isUnlocked ? 1 : progress
      };
    });
    
    setAchievements(achievementsWithProgress);
  }, [xpData]);

  const filteredAchievements = activeCategory === 'all' 
    ? achievements 
    : achievements.filter(ach => ach.type === activeCategory);

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;

  return (
    <LinearGradient
      colors={['#0f0c29', '#302b63', '#24243e']}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Achievements</Text>
        <Text style={styles.subtitle}>
          {unlockedCount} of {totalCount} unlocked
        </Text>
      </View>
      
      <View style={styles.categories}>
        <TouchableOpacity 
          style={[styles.category, activeCategory === 'all' && styles.activeCategory]}
          onPress={() => setActiveCategory('all')}
        >
          <Text style={styles.categoryText}>All</Text>
        </TouchableOpacity>
        
        {Object.values(ACHIEVEMENT_CATEGORIES).map(category => (
          <TouchableOpacity 
            key={category}
            style={[styles.category, activeCategory === category && styles.activeCategory]}
            onPress={() => setActiveCategory(category)}
          >
            <Text style={styles.categoryText}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <FlatList
        data={filteredAchievements}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <AchievementCard 
            achievement={item} 
            unlocked={item.unlocked}
            progress={item.progress}
          />
        )}
        contentContainerStyle={styles.achievementsList}
        showsVerticalScrollIndicator={false}
      />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    fontFamily: 'Inter-Bold',
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    fontFamily: 'Inter-Medium',
  },
  categories: {
    flexDirection: 'row',
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  category: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 8,
    marginBottom: 8,
  },
  activeCategory: {
    backgroundColor: '#6e45e2',
  },
  categoryText: {
    color: '#fff',
    fontFamily: 'Inter-Medium',
    fontSize: 14,
  },
  achievementsList: {
    paddingBottom: 24,
  },
  achievementCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)', 
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#6e45e2',
  },
  lockedAchievement: {
    opacity: 0.7,
  },
  achievementIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(110, 69, 226, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  achievementEmoji: {
    fontSize: 24,
  },
  achievementContent: {
    flex: 1,
  },
  achievementTitle: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  achievementDesc: {
    color: '#bbb',
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6e45e2',
    borderRadius: 3,
  },
  progressText: {
    color: '#aaa',
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    minWidth: 36,
    textAlign: 'right',
  },
  rewardBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  rewardText: {
    color: '#4CAF50',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },
  unlockedBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#4CAF50',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedIcon: {
    marginLeft: 4,
  },
});

export default AchievementsScreen;
