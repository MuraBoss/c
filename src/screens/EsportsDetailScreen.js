import React, { useState, useEffect, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Linking, 
  Share,
  ActivityIndicator,
  useWindowDimensions
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getStatusBarHeight } from 'react-native-status-bar-height';
import RenderHtml from 'react-native-render-html';
import * as WebBrowser from 'expo-web-browser';

import EsportsFeatureWrapper from '../components/EsportsFeatureWrapper';
import OptimizedImage from '../components/OptimizedImage';
import { trackScreenView, trackEvent, trackError } from '../utils/esportsAnalytics';
import { format } from 'date-fns';

const EsportsDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const { item } = route.params || {};
  
  const [loading, setLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  
  // Track screen view when component mounts
  useEffect(() => {
    if (item?.id) {
      trackScreenView(`EsportsDetail_${item.type}`, { itemId: item.id });
    }
  }, [item]);

  const handleBack = () => {
    trackEvent('esports_detail_back', { itemId: item?.id });
    navigation.goBack();
  };

  const handleShare = async () => {
    try {
      trackEvent('esports_share', { itemId: item?.id });
      await Share.share({
        message: `Check this out: ${item.title} - ${item.url || ''}`,
        title: item.title,
      });
    } catch (error) {
      trackError('share_error', error, { itemId: item?.id });
    }
  };

  const handleOpenInBrowser = async () => {
    if (!item?.url) return;
    
    trackEvent('esports_open_in_browser', { itemId: item.id, url: item.url });
    
    try {
      await WebBrowser.openBrowserAsync(item.url, {
        toolbarColor: '#1A1A2E',
        controlsColor: '#8A2BE2',
        dismissButtonStyle: 'done',
      });
    } catch (error) {
      trackError('browser_open_error', error, { itemId: item.id, url: item.url });
    }
  };

  const handleToggleFavorite = async () => {
    try {
      setLoading(true);
      
      // TODO: Implement favorite toggle logic
      const newFavoriteState = !isFavorite;
      setIsFavorite(newFavoriteState);
      
      trackEvent('esports_toggle_favorite', { 
        itemId: item.id, 
        isFavorite: newFavoriteState 
      });
    } catch (error) {
      trackError('favorite_toggle_error', error, { itemId: item.id });
    } finally {
      setLoading(false);
    }
  };

  const renderContent = () => {
    if (!item) {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorText}>No item data available</Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.container}>
        {item.image && (
          <OptimizedImage 
            source={{ uri: item.image }} 
            style={styles.image}
            resizeMode="cover"
            placeholderColor="#1E1E1E"
          />
        )}
        
        <View style={styles.content}>
          <Text style={styles.title}>{item.title}</Text>
          
          {(item.published_at || item.timestamp) && (
            <Text style={styles.date}>
              {format(new Date(item.published_at || item.timestamp), 'MMMM d, yyyy')}
            </Text>
          )}
          
          {item.author && (
            <Text style={styles.author}>By {item.author}</Text>
          )}
          
          {item.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Summary</Text>
              <Text style={styles.text}>{item.description}</Text>
            </View>
          )}
          
          {item.content && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Details</Text>
              <RenderHtml
                contentWidth={width - 40}
                source={{ html: item.content }}
                baseStyle={styles.htmlContent}
                tagsStyles={{
                  p: { color: '#E0E0E0', marginBottom: 10 },
                  a: { color: '#8A2BE2', textDecorationLine: 'none' },
                  h1: { color: '#FFF', fontSize: 24, marginVertical: 15 },
                  h2: { color: '#FFF', fontSize: 20, marginVertical: 12 },
                  h3: { color: '#FFF', fontSize: 18, marginVertical: 10 },
                  ul: { marginBottom: 10 },
                  li: { color: '#E0E0E0', marginBottom: 5 },
                }}
                onLinkPress={(e, href) => {
                  trackEvent('esports_content_link_click', { url: href });
                  Linking.openURL(href);
                  return false;
                }}
              />
            </View>
          )}
          
          {item.teams && item.teams.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Teams</Text>
              <View style={styles.teamsContainer}>
                {item.teams.map((team, index) => (
                  <View key={index} style={styles.teamItem}>
                    {team.image && (
                      <OptimizedImage
                        source={{ uri: team.image }}
                        style={styles.teamImage}
                        resizeMode="contain"
                        placeholderColor="#2A2A3A"
                      />
                    )}
                    <Text style={styles.teamName}>{team.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          
          {item.players && item.players.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Players</Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.playersContainer}
              >
                {item.players.map((player, index) => (
                  <View key={index} style={styles.playerCard}>
                    {player.image && (
                      <OptimizedImage
                        source={{ uri: player.image }}
                        style={styles.playerImage}
                        resizeMode="cover"
                        placeholderColor="#2A2A3A"
                      />
                    )}
                    <Text style={styles.playerName} numberOfLines={1}>
                      {player.name}
                    </Text>
                    {player.role && (
                      <Text style={styles.playerRole} numberOfLines={1}>
                        {player.role}
                      </Text>
                    )}
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
          
          {item.url && (
            <TouchableOpacity 
              style={styles.externalLink}
              onPress={handleOpenInBrowser}
            >
              <Text style={styles.externalLinkText}>Read full article</Text>
              <Ionicons name="open-outline" size={16} color="#8A2BE2" />
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <EsportsFeatureWrapper 
      featureName="esports_detail"
      onError={(err) => {
        console.error('Esports detail error:', err);
        trackError('esports_detail_error', err, { itemId: item?.id });
      }}
    >
      <View style={styles.container}>
        {/* Header */}
        <LinearGradient
          colors={['rgba(26, 26, 46, 0.9)', 'rgba(26, 26, 46, 0.7)', 'transparent']}
          style={styles.header}
        >
          <TouchableOpacity 
            style={styles.backButton}
            onPress={handleBack}
          >
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleToggleFavorite}
              disabled={loading}
            >
              <Ionicons 
                name={isFavorite ? 'heart' : 'heart-outline'} 
                size={24} 
                color={isFavorite ? '#FF3B30' : '#FFF'} 
              />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleShare}
            >
              <Ionicons name="share-social-outline" size={22} color="#FFF" />
            </TouchableOpacity>
          </View>
        </LinearGradient>
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : (
          renderContent()
        )}
      </View>
    </EsportsFeatureWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1A',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: getStatusBarHeight() + 10,
    paddingBottom: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F0F1A',
  },
  image: {
    width: '100%',
    height: 250,
    backgroundColor: '#2A2A3A',
  },
  content: {
    padding: 20,
  },
  title: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    lineHeight: 32,
  },
  date: {
    color: '#8A8A8A',
    fontSize: 14,
    marginBottom: 4,
  },
  author: {
    color: '#AAA',
    fontSize: 14,
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: '#8A2BE2',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  text: {
    color: '#E0E0E0',
    fontSize: 16,
    lineHeight: 24,
  },
  htmlContent: {
    color: '#E0E0E0',
    fontSize: 16,
    lineHeight: 24,
  },
  teamsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  teamItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E2E',
    borderRadius: 8,
    padding: 10,
    marginRight: 10,
    marginBottom: 10,
  },
  teamImage: {
    width: 24,
    height: 24,
    marginRight: 8,
    borderRadius: 12,
  },
  teamName: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
  },
  playersContainer: {
    paddingVertical: 10,
  },
  playerCard: {
    width: 120,
    marginRight: 12,
    backgroundColor: '#1E1E2E',
    borderRadius: 10,
    overflow: 'hidden',
  },
  playerImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#2A2A3A',
  },
  playerName: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    padding: 8,
  },
  playerRole: {
    color: '#8A8A8A',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  externalLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(138, 43, 226, 0.1)',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  externalLinkText: {
    color: '#8A2BE2',
    fontSize: 16,
    fontWeight: '500',
    marginRight: 8,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default EsportsDetailScreen;
