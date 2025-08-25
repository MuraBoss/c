import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform,
  Alert,
  Keyboard,
  TouchableWithoutFeedback
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { RichEditor, RichToolbar } from 'react-native-pell-rich-editor';

const PulseFeedCreateScreen = ({ navigation }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const richText = useRef();
  
  // Keyboard visibility listener
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => setKeyboardVisible(false)
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Missing Information', 'Please add a title and content to your post');
      return;
    }
    
    try {
      setIsSubmitting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // TODO: Implement actual post creation logic
      console.log('Creating post:', { title, content });
      
      // Simulate network request
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Show success and navigate back
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHead = () => {
    richText.current?.setSelectedStyles('h1');
  };

  const handleBold = () => {
    richText.current?.setSelectedStyles('bold');
  };

  const handleItalic = () => {
    richText.current?.setSelectedStyles('italic');
  };

  const handleBulletList = () => {
    richText.current?.setSelectedStyles('unorderedlist');
  };

  const handleNumberedList = () => {
    richText.current?.setSelectedStyles('orderedlist');
  };

  const handleInsertLink = () => {
    // This would normally open a dialog to enter URL
    const url = 'https://example.com';
    richText.current?.insertLink('Link', url);
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        <LinearGradient
          colors={['#0f0c29', '#302b63', '#24243e']}
          style={styles.gradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Ionicons name="close" size={28} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Pulse Feed Post</Text>
            <TouchableOpacity 
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={[styles.postButton, isSubmitting && styles.disabledButton]}
            >
              <Text style={styles.postButtonText}>
                {isSubmitting ? 'Posting...' : 'Post'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.content}
            keyboardShouldPersistTaps="always"
          >
            {/* Title Input */}
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.titleInput}
                placeholder="Title"
                placeholderTextColor="#888"
                value={title}
                onChangeText={setTitle}
                maxLength={100}
              />
              <Text style={styles.charCount}>
                {title.length}/100
              </Text>
            </View>

            {/* Rich Text Editor */}
            <View style={styles.editorContainer}>
              <RichEditor
                ref={richText}
                onChange={setContent}
                placeholder="Share your thoughts..."
                style={styles.editor}
                initialContentHTML=""
                useContainer={true}
                editorStyle={{
                  backgroundColor: 'transparent',
                  color: 'white',
                  placeholderColor: '#666',
                  cssText: `
                    body {
                      font-size: 16px;
                      line-height: 1.5;
                      color: white;
                      padding: 0;
                      margin: 0;
                    }
                    h1 {
                      font-size: 24px;
                      font-weight: bold;
                      margin: 10px 0;
                    }
                    p {
                      margin: 10px 0;
                    }
                    a {
                      color: #8a2be2;
                      text-decoration: underline;
                    }
                    ul, ol {
                      margin: 10px 0;
                      padding-left: 20px;
                    }
                    li {
                      margin: 5px 0;
                    }
                  `
                }}
              />
            </View>

            {/* Post Options */}
            <View style={styles.optionsContainer}>
              <TouchableOpacity style={styles.optionButton}>
                <Ionicons name="image" size={20} color="#8a2be2" />
                <Text style={styles.optionText}>Add Image</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionButton}>
                <Ionicons name="link" size={20} color="#8a2be2" />
                <Text style={styles.optionText}>Add Link</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionButton}>
                <Ionicons name="pricetag" size={20} color="#8a2be2" />
                <Text style={styles.optionText}>Add Tags</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Rich Text Toolbar */}
          {keyboardVisible && (
            <RichToolbar
              editor={richText}
              actions={[
                'head', 'bold', 'italic', 'unorderedList', 'orderedList', 'insertLink'
              ]}
              onPressAddImage={() => console.log('Add image')}
              onInsertLink={handleInsertLink}
              iconMap={{
                head: () => <Text style={styles.toolbarButton}>H</Text>,
                bold: () => <Ionicons name="md-remove" size={24} color="white" />,
                italic: () => <Ionicons name="md-remove" size={24} color="white" style={{fontStyle: 'italic'}} />,
                unorderedList: () => <Ionicons name="list" size={24} color="white" />,
                orderedList: () => <Ionicons name="list-number" size={24} color="white" />,
                insertLink: () => <Ionicons name="link" size={24} color="white" />,
              }}
              style={styles.richTextToolbar}
              selectedIconTint="#8a2be2"
              iconTint="white"
              selectedButtonStyle={styles.selectedButton}
            />
          )}
        </LinearGradient>
      </View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0c29',
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Inter-Bold',
  },
  postButton: {
    backgroundColor: '#8a2be2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  disabledButton: {
    opacity: 0.5,
  },
  postButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  inputContainer: {
    marginBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
  },
  titleInput: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    padding: 0,
    marginBottom: 4,
  },
  charCount: {
    color: '#666',
    textAlign: 'right',
    fontSize: 12,
  },
  editorContainer: {
    flex: 1,
    minHeight: 200,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  editor: {
    flex: 1,
    color: 'white',
    fontSize: 16,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  optionText: {
    color: 'white',
    marginLeft: 6,
    fontSize: 14,
  },
  richTextToolbar: {
    backgroundColor: '#1a1a2e',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 8,
  },
  toolbarButton: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    paddingHorizontal: 8,
  },
  selectedButton: {
    backgroundColor: 'rgba(138, 43, 226, 0.2)',
  },
});

export default PulseFeedCreateScreen;
