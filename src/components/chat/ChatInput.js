import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Keyboard,
  Animated,
  KeyboardAvoidingView,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import MediaPicker from './MediaPicker';
import { uploadFile } from '../../services/mediaService';
import { MEDIA_TYPES } from '../../services/mediaService';

const ChatInput = ({
  onSend,
  onTypingStart,
  onTypingEnd,
  placeholder = 'Type a message...',
  chatId,
  userId,
  isTyping = false,
  disabled = false,
}) => {
  const [message, setMessage] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [mediaPickerVisible, setMediaPickerVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [inputHeight, setInputHeight] = useState(40);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  
  const inputRef = useRef();
  const theme = useTheme();
  const slideAnim = useRef(new Animated.Value(0)).current;
  
  // Animation for send button
  const sendButtonScale = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });
  
  // Handle keyboard events
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        setKeyboardVisible(true);
      }
    );
    
    const keyboardDidHideListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
        setKeyboardVisible(false);
      }
    );
    
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);
  
  // Animate send button when message is not empty
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: message.trim() ? 1 : 0,
      useNativeDriver: true,
      tension: 50,
      friction: 10,
    }).start();
  }, [message]);
  
  // Handle input focus
  const handleFocus = () => {
    setIsFocused(true);
    if (onTypingStart) onTypingStart();
  };
  
  // Handle input blur
  const handleBlur = () => {
    setIsFocused(false);
    if (onTypingEnd) onTypingEnd();
  };
  
  // Handle text input change
  const handleChangeText = (text) => {
    setMessage(text);
    
    // Notify parent about typing
    if (text.trim() && onTypingStart) {
      onTypingStart();
    } else if (!text.trim() && onTypingEnd) {
      onTypingEnd();
    }
  };
  
  // Handle send button press
  const handleSend = async () => {
    if ((!message.trim() && selectedMedia.length === 0) || disabled) {
      return;
    }
    
    try {
      // Haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      // Create message object
      const messageObj = {
        text: message.trim(),
        media: [...selectedMedia],
        timestamp: new Date().toISOString(),
        senderId: userId,
        chatId,
      };
      
      // Call the onSend callback with the message
      if (onSend) {
        await onSend(messageObj);
        
        // Reset input and selected media
        setMessage('');
        setSelectedMedia([]);
        
        // Notify parent that typing has ended
        if (onTypingEnd) onTypingEnd();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // You might want to show an error message to the user here
    }
  };
  
  // Handle media selection
  const handleMediaSelected = async (media) => {
    if (!media) return;
    
    try {
      // Add the media to the selected media array
      setSelectedMedia(prev => [...prev, {
        ...media,
        id: Date.now().toString(),
        isUploading: true
      }]);
      
      // Upload the media file
      setIsUploading(true);
      setUploadProgress(0);
      
      const uploadedFile = await uploadFile(
        media.uri,
        `chats/${chatId}/media`,
        (progress) => {
          setUploadProgress(progress);
        }
      );
      
      // Update the media item with the uploaded file URL
      setSelectedMedia(prev => 
        prev.map(item => 
          item.uri === media.uri 
            ? { 
                ...item, 
                url: uploadedFile.url,
                path: uploadedFile.path,
                mimeType: uploadedFile.mimeType,
                size: uploadedFile.size,
                isUploading: false,
                uploadProgress: 100
              } 
            : item
        )
      );
      
    } catch (error) {
      console.error('Error uploading media:', error);
      
      // Remove the media item if upload fails
      setSelectedMedia(prev => prev.filter(item => item.uri !== media.uri));
      
      // Show error to user (you might want to use a toast or alert here)
      alert('Failed to upload media. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };
  
  // Remove a media item
  const removeMedia = (id) => {
    setSelectedMedia(prev => prev.filter(item => item.id !== id));
  };
  
  // Handle keyboard submit
  const handleSubmitEditing = () => {
    if (message.trim() || selectedMedia.length > 0) {
      handleSend();
    }
  };
  
  // Render media previews
  const renderMediaPreviews = () => {
    if (selectedMedia.length === 0) return null;
    
    return (
      <View style={styles.mediaPreviewsContainer}>
        {selectedMedia.map((media) => (
          <View key={media.id} style={styles.mediaPreviewWrapper}>
            <View style={styles.mediaPreview}>
              {media.type === MEDIA_TYPES.IMAGE && (
                <Image
                  source={{ uri: media.uri }}
                  style={styles.mediaThumbnail}
                  resizeMode="cover"
                />
              )}
              {media.type === MEDIA_TYPES.VIDEO && (
                <View style={styles.videoThumbnail}>
                  <Ionicons name="play" size={24} color="#fff" />
                </View>
              )}
              {media.type === MEDIA_TYPES.FILE && (
                <View style={styles.fileThumbnail}>
                  <Ionicons name="document" size={24} color="#8a2be2" />
                </View>
              )}
              
              {media.isUploading && (
                <View style={styles.uploadProgress}>
                  <View 
                    style={[
                      styles.uploadProgressBar,
                      { width: `${media.uploadProgress || 0}%` }
                    ]} 
                  />
                  <Text style={styles.uploadProgressText}>
                    {Math.round(media.uploadProgress || 0)}%
                  </Text>
                </View>
              )}
              
              <TouchableOpacity 
                style={styles.removeMediaButton}
                onPress={() => removeMedia(media.id)}
              >
                <Ionicons name="close-circle" size={20} color="#ef4444" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
    );
  };
  
  // Determine if the send button should be enabled
  const isSendEnabled = message.trim().length > 0 || selectedMedia.length > 0;
  
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? keyboardHeight : 0}
      style={styles.container}
    >
      {renderMediaPreviews()}
      
      <View style={[
        styles.inputContainer,
        isFocused && styles.inputContainerFocused,
        { backgroundColor: theme.colors.background }
      ]}>
        <TouchableOpacity 
          style={styles.attachButton}
          onPress={() => {
            Keyboard.dismiss();
            setMediaPickerVisible(true);
          }}
          disabled={disabled}
        >
          <Ionicons 
            name="attach" 
            size={24} 
            color={isFocused ? theme.colors.primary : theme.colors.text} 
          />
        </TouchableOpacity>
        
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            { 
              color: theme.colors.text,
              maxHeight: 120,
              minHeight: 40,
              height: Math.max(40, inputHeight)
            }
          ]}
          value={message}
          onChangeText={handleChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text + '80'}
          multiline
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={handleSubmitEditing}
          blurOnSubmit={false}
          editable={!disabled}
          onContentSizeChange={(e) => {
            setInputHeight(e.nativeEvent.contentSize.height);
          }}
          returnKeyType="send"
          enablesReturnKeyAutomatically={true}
        />
        
        <Animated.View 
          style={[
            styles.sendButtonContainer,
            { 
              opacity: slideAnim,
              transform: [{ scale: sendButtonScale }],
            }
          ]}
        >
          <TouchableOpacity 
            style={[
              styles.sendButton,
              { 
                backgroundColor: isSendEnabled 
                  ? theme.colors.primary 
                  : theme.colors.border,
              }
            ]}
            onPress={handleSend}
            disabled={!isSendEnabled || disabled}
          >
            <Ionicons 
              name={isSendEnabled ? "send" : "mic"} 
              size={20} 
              color="#fff" 
            />
          </TouchableOpacity>
        </Animated.View>
      </View>
      
      <MediaPicker
        visible={mediaPickerVisible}
        onClose={() => setMediaPickerVisible(false)}
        onMediaSelected={handleMediaSelected}
        onUploadProgress={(progress) => setUploadProgress(progress)}
        onUploadComplete={(uploadedMedia) => {
          setSelectedMedia(prev => [
            ...prev.filter(m => m.uri !== uploadedMedia.uri),
            { ...uploadedMedia, id: Date.now().toString(), isUploading: false }
          ]);
        }}
        onError={(error) => {
          console.error('Media picker error:', error);
          // You might want to show an error message to the user here
        }}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    backgroundColor: '#fff',
  },
  mediaPreviewsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  mediaPreviewWrapper: {
    margin: 4,
  },
  mediaPreview: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  mediaThumbnail: {
    width: '100%',
    height: '100%',
  },
  videoThumbnail: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileThumbnail: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadProgress: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  uploadProgressBar: {
    height: '100%',
    backgroundColor: '#8a2be2',
  },
  uploadProgressText: {
    position: 'absolute',
    top: -20,
    right: 0,
    fontSize: 10,
    color: '#8a2be2',
    fontWeight: 'bold',
  },
  removeMediaButton: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 10,
    padding: 2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  inputContainerFocused: {
    borderTopColor: 'rgba(138, 43, 226, 0.3)',
  },
  attachButton: {
    padding: 8,
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginRight: 8,
    textAlignVertical: 'center',
  },
  sendButtonContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  sendButton: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ChatInput;
