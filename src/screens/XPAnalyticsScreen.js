import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { XPContext } from '../contexts/XPContext';
import { getXPAnalytics } from '../services/xpService';

const XPAnalyticsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { xp, level, totalXp, dailyStreak } = useContext(XPContext);
  const [timeRange, setTimeRange] = useState('week');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    xpHistory: [],
    xpByActivity: {},
    streakHistory: [],
    achievements: []
  });

  const loadAnalytics = useCallback(async () => {
    if (!user?.uid) return;
    
    try {
      setLoading(true);
      const data = await getXPAnalytics(user.uid, timeRange);
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to load XP analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.uid, timeRange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const renderTimeRangeSelector = () => (
    <View style={styles.timeRangeContainer}>
      {['day', 'week', 'month', 'all'].map((range) => (
        <TouchableOpacity
          key={range}
          style={[
            styles.timeRangeButton,
            timeRange === range && styles.timeRangeButtonActive
          ]}
          onPress={() => setTimeRange(range)}
        >
          <Text style={[
            styles.timeRangeText,
            timeRange === range && styles.timeRangeTextActive
          ]}>
            {range.charAt(0).toUpperCase() + range.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderXPGraph = () => {
    if (loading) return <ActivityIndicator size="small" color="#6C5CE7" />;
    
    const labels = analytics.xpHistory.map((_, i) => {
      if (timeRange === 'day') return `${i * 4}:00`;
      if (timeRange === 'week') return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][i % 7];
      return `Week ${i + 1}`;
    });

    const data = {
      labels,
      datasets: [{
        data: analytics.xpHistory,
        color: (opacity = 1) => `rgba(108, 92, 231, ${opacity})`,
        strokeWidth: 2
      }]
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>XP Progress</Text>
        <LineChart
          data={data}
          width={300}
          height={200}
          chartConfig={chartConfig}
          bezier
          style={styles.chart}
        />
      </View>
    );
  };

  const renderActivityBreakdown = () => {
    if (loading) return <ActivityIndicator size="small" color="#6C5CE7" />;
    
    const activities = Object.entries(analytics.xpByActivity);
    if (activities.length === 0) return null;

    const data = activities.map(([activity, value], index) => ({
      name: activity,
      xp: value,
      color: `hsl(${index * 137.5 % 360}, 70%, 60%)`,
      legendFontColor: '#7F7F7F',
      legendFontSize: 12,
    }));

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>XP by Activity</Text>
        <PieChart
          data={data}
          width={300}
          height={200}
          chartConfig={chartConfig}
          accessor="xp"
          backgroundColor="transparent"
          paddingLeft="15"
          absolute
        />
      </View>
    );
  };

  const renderAchievementsProgress = () => {
    if (loading) return <ActivityIndicator size="small" color="#6C5CE7" />;
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Achievements</Text>
        {analytics.achievements.map((ach) => (
          <View key={ach.id} style={styles.achievementRow}>
            <Text style={styles.achievementName}>{ach.name}</Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${Math.min(100, (ach.progress / ach.target) * 100)}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              {ach.progress} / {ach.target}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  if (loading && !analytics.xpHistory?.length) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#1A1A2E', '#16213E', '#0F3460']}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.title}>XP Analytics</Text>
          <View style={styles.headerIcons}>
            <TouchableOpacity onPress={loadAnalytics}>
              <MaterialIcons name="refresh" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{level}</Text>
            <Text style={styles.statLabel}>Level</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{xp}</Text>
            <Text style={styles.statLabel}>XP</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{dailyStreak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
        </View>

        {renderTimeRangeSelector()}
        {renderXPGraph()}
        {renderActivityBreakdown()}
        {renderAchievementsProgress()}
      </ScrollView>
    </LinearGradient>
  );
};

const chartConfig = {
  backgroundColor: '#1A1A2E',
  backgroundGradientFrom: '#1A1A2E',
  backgroundGradientTo: '#16213E',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
  style: {
    borderRadius: 16,
  },
  propsForDots: {
    r: '4',
    strokeWidth: '2',
    stroke: '#6C5CE7',
  },
  propsForBackgroundLines: {
    stroke: 'rgba(255, 255, 255, 0.1)',
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    marginRight: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    flex: 1,
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)', 
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 4,
  },
  timeRangeButton: {
    flex: 1,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  timeRangeButtonActive: {
    backgroundColor: 'rgba(108, 92, 231, 0.2)',
  },
  timeRangeText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    fontWeight: '500',
  },
  timeRangeTextActive: {
    color: '#6C5CE7',
    fontWeight: 'bold',
  },
  chartContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  achievementName: {
    color: '#FFF',
    fontSize: 12,
    width: 100,
    marginRight: 8,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
    marginRight: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6C5CE7',
    borderRadius: 4,
  },
  progressText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    minWidth: 60,
    textAlign: 'right',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
  },
});

export default XPAnalyticsScreen;
