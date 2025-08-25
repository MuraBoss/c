import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, SafeAreaView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useChiChiState } from '../contexts/ChiChiStateContext';
import ChiChiStatus from '../components/ChiChiStatus';

const ChiChiFeedScreen = ({ navigation }) => {
  const { statuses, isLoading, loadStatuses } = useChiChiState();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStatuses();
    setRefreshing(false);
  }, [loadStatuses]);

  useEffect(() => {
    loadStatuses();
  }, [loadStatuses]);

  const renderItem = ({ item }) => (
    <View style={styles.statusItem}>
      <ChiChiStatus message={item.message} style={styles.statusBubble} />
      <Text style={styles.timestamp}>
        {new Date(item.timestamp?.toDate?.() || item.timestamp).toLocaleString()}
      </Text>
    </View>
  );

  return (
    <LinearGradient
      colors={['#0A0A1A', '#1A1A2E']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Chi-Chi's Corner</Text>
          <View style={styles.headerRight} />
        </View>

        <FlatList
          data={statuses}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#8A2BE2', '#DA1F62']}
              tintColor="#8A2BE2"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubble-ellipses-outline" size={60} color="#444" />
              <Text style={styles.emptyText}>No Chi-Chi messages yet!</Text>
              <Text style={styles.emptySubtext}>Interact with the app to see Chi-Chi's playful comments.</Text>
            </View>
          }
        />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(138, 43, 226, 0.2)',
  },
  backButton: {
    padding: 8,
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  headerRight: {
    width: 40, // Same as back button for balance
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  statusItem: {
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  statusBubble: {
    maxWidth: '85%',
  },
  timestamp: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 12,
    fontFamily: 'Inter-Regular',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: '#666',
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#444',
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default ChiChiFeedScreen;
