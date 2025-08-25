import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Image, 
  Linking, 
  TouchableOpacity,
  SafeAreaView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const NewsDetailScreen = ({ route, navigation }) => {
  const { article } = route.params;

  const openInBrowser = async (url) => {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      console.log(`Don't know how to open this URL: ${url}`);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#0f0c29', '#302b63', '#24243e']}
        style={styles.background}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Article</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.scrollView}>
          {article.urlToImage ? (
            <Image 
              source={{ uri: article.urlToImage }} 
              style={styles.articleImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="newspaper-outline" size={48} color="#8a8a8a" />
            </View>
          )}

          <View style={styles.contentContainer}>
            <Text style={styles.title}>{article.title}</Text>
            
            <View style={styles.metaContainer}>
              <Text style={styles.source}>{article.source?.name || 'Unknown Source'}</Text>
              <Text style={styles.date}>{formatDate(article.publishedAt)}</Text>
            </View>

            <Text style={styles.content}>
              {article.content || article.description || 'No content available.'}
            </Text>

            {article.url && (
              <TouchableOpacity 
                style={styles.readMoreButton}
                onPress={() => openInBrowser(article.url)}
              >
                <Text style={styles.readMoreText}>Read Full Article</Text>
                <Ionicons name="open-outline" size={16} color="#8a2be2" />
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  background: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  scrollView: {
    flex: 1,
  },
  articleImage: {
    width: '100%',
    height: 250,
    backgroundColor: '#1a1a2e',
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    padding: 20,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 16,
    lineHeight: 32,
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    alignItems: 'center',
  },
  source: {
    color: '#8a2be2',
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  date: {
    color: '#8a8a8a',
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  content: {
    color: '#e0e0e0',
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    lineHeight: 24,
    marginBottom: 24,
  },
  readMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 12,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(138, 43, 226, 0.5)',
    borderRadius: 8,
  },
  readMoreText: {
    color: '#8a2be2',
    fontFamily: 'Inter_600SemiBold',
    marginRight: 8,
  },
});

export default NewsDetailScreen;
