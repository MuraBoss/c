import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Modal, 
  Animated, 
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const FolderCreationModal = ({
  visible = false,
  onClose = () => {},
  onSubmit = () => {},
  folder = null, // For editing existing folder
  title = 'New Folder',
  submitButtonText = 'Create',
  theme = 'dark'
}) => {
  const [folderName, setFolderName] = useState(folder?.name || '');
  const [isPrivate, setIsPrivate] = useState(folder?.isPrivate || false);
  const [description, setDescription] = useState(folder?.description || '');
  const [errors, setErrors] = useState({});
  
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // Reset form when modal becomes visible or folder prop changes
  useEffect(() => {
    if (visible) {
      setFolderName(folder?.name || '');
      setIsPrivate(folder?.isPrivate || false);
      setDescription(folder?.description || '');
      setErrors({});
      
      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 10,
        }),
      ]).start();
    } else {
      // Reset animations when modal is hidden
      fadeAnim.setValue(0);
      slideAnim.setValue(0);
    }
  }, [visible, folder, fadeAnim, slideAnim]);
  
  const handleSubmit = () => {
    // Validate form
    const validationErrors = {};
    
    if (!folderName.trim()) {
      validationErrors.folderName = 'Folder name is required';
    } else if (folderName.length > 30) {
      validationErrors.folderName = 'Folder name is too long (max 30 characters)';
    }
    
    if (description.length > 200) {
      validationErrors.description = 'Description is too long (max 200 characters)';
    }
    
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    // If validation passes, submit the form
    const folderData = {
      id: folder?.id || `folder_${Date.now()}`,
      name: folderName.trim(),
      description: description.trim(),
      isPrivate,
      createdAt: folder?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      trackIds: folder?.trackIds || [],
    };
    
    onSubmit(folderData);
    handleClose();
  };
  
  const handleClose = () => {
    Keyboard.dismiss();
    
    // Animate out before closing
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };
  
  const handleBackdropPress = () => {
    if (folderName.trim() || description.trim()) {
      Alert.alert(
        'Discard changes?',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: handleClose },
        ]
      );
    } else {
      handleClose();
    }
  };
  
  // Animation styles
  const modalContainerStyle = {
    ...styles.modalContainer,
    backgroundColor: theme === 'dark' ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.5)',
  };
  
  const modalContentStyle = {
    ...styles.modalContent,
    backgroundColor: theme === 'dark' ? '#1e1e2e' : '#fff',
    transform: [
      {
        translateY: slideAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [300, 0],
        }),
      },
    ],
  };
  
  const textColor = theme === 'dark' ? '#fff' : '#333';
  const inputStyle = {
    ...styles.input,
    color: textColor,
    borderColor: theme === 'dark' ? '#444' : '#ddd',
    backgroundColor: theme === 'dark' ? '#2a2a3a' : '#f8f8f8',
  };
  
  const descriptionStyle = {
    ...styles.descriptionInput,
    color: textColor,
    borderColor: theme === 'dark' ? '#444' : '#ddd',
    backgroundColor: theme === 'dark' ? '#2a2a3a' : '#f8f8f8',
  };
  
  const labelStyle = {
    ...styles.label,
    color: theme === 'dark' ? '#bbb' : '#666',
  };
  
  const errorTextStyle = {
    ...styles.errorText,
    color: '#ff4d4f',
  };
  
  const buttonStyle = {
    ...styles.button,
    backgroundColor: theme === 'dark' ? '#8a2be2' : '#7b1fa2',
  };
  
  const buttonText = {
    ...styles.buttonText,
    color: '#fff',
  };
  
  const closeButtonStyle = {
    ...styles.closeButton,
    backgroundColor: theme === 'dark' ? '#2a2a3a' : '#f0f0f0',
  };
  
  const privateToggleStyle = {
    ...styles.privateToggle,
    backgroundColor: isPrivate 
      ? (theme === 'dark' ? '#8a2be2' : '#7b1fa2')
      : (theme === 'dark' ? '#2a2a3a' : '#f0f0f0'),
  };
  
  const privateToggleText = {
    color: isPrivate ? '#fff' : (theme === 'dark' ? '#bbb' : '#666'),
    marginLeft: 8,
    fontFamily: 'Inter-Medium',
  };
  
  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleBackdropPress}
    >
      <TouchableWithoutFeedback onPress={handleBackdropPress}>
        <Animated.View 
          style={[modalContainerStyle, { opacity: fadeAnim }]}
          pointerEvents={visible ? 'auto' : 'none'}
        >
          <TouchableWithoutFeedback>
            <Animated.View 
              style={modalContentStyle}
              onStartShouldSetResponder={() => true}
            >
              <View style={styles.header}>
                <Text style={[styles.title, { color: textColor }]}>
                  {title}
                </Text>
                <TouchableOpacity 
                  style={closeButtonStyle}
                  onPress={handleBackdropPress}
                  hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                >
                  <Ionicons 
                    name="close" 
                    size={24} 
                    color={theme === 'dark' ? '#bbb' : '#666'} 
                  />
                </TouchableOpacity>
              </View>
              
              <View style={styles.form}>
                <View style={styles.formGroup}>
                  <Text style={labelStyle}>Folder Name</Text>
                  <TextInput
                    style={[
                      inputStyle,
                      errors.folderName && styles.inputError
                    ]}
                    placeholder="My Awesome Playlist"
                    placeholderTextColor={theme === 'dark' ? '#555' : '#999'}
                    value={folderName}
                    onChangeText={(text) => {
                      setFolderName(text);
                      if (errors.folderName) {
                        setErrors({ ...errors, folderName: undefined });
                      }
                    }}
                    autoFocus
                    maxLength={30}
                    returnKeyType="next"
                    onSubmitEditing={() => {
                      this.descriptionInput?.focus();
                    }}
                  />
                  {errors.folderName && (
                    <Text style={errorTextStyle}>{errors.folderName}</Text>
                  )}
                </View>
                
                <View style={styles.formGroup}>
                  <Text style={labelStyle}>
                    Description <Text style={styles.optionalText}>(optional)</Text>
                  </Text>
                  <TextInput
                    ref={(ref) => { this.descriptionInput = ref; }}
                    style={[
                      descriptionStyle,
                      errors.description && styles.inputError
                    ]}
                    placeholder="Add a description for your folder"
                    placeholderTextColor={theme === 'dark' ? '#555' : '#999'}
                    value={description}
                    onChangeText={(text) => {
                      setDescription(text);
                      if (errors.description) {
                        setErrors({ ...errors, description: undefined });
                      }
                    }}
                    multiline
                    maxLength={200}
                    numberOfLines={3}
                    textAlignVertical="top"
                    blurOnSubmit={true}
                  />
                  <View style={styles.charCountContainer}>
                    <Text style={[styles.charCount, { color: theme === 'dark' ? '#666' : '#999' }]}>
                      {description.length}/200
                    </Text>
                  </View>
                  {errors.description && (
                    <Text style={errorTextStyle}>{errors.description}</Text>
                  )}
                </View>
                
                <TouchableOpacity 
                  style={styles.privateToggleContainer}
                  onPress={() => setIsPrivate(!isPrivate)}
                >
                  <View style={privateToggleStyle}>
                    <Ionicons 
                      name={isPrivate ? 'lock-closed' : 'lock-open'} 
                      size={18} 
                      color={isPrivate ? '#fff' : (theme === 'dark' ? '#bbb' : '#666')} 
                    />
                  </View>
                  <Text style={privateToggleText}>
                    {isPrivate ? 'Private' : 'Public'}
                  </Text>
                </TouchableOpacity>
                
                <Text style={[styles.privacyNote, { color: theme === 'dark' ? '#777' : '#999' }]}>
                  {isPrivate 
                    ? 'Only you can see this folder and its contents.'
                    : 'Anyone with the link can view this folder.'
                  }
                </Text>
                
                <TouchableOpacity 
                  style={buttonStyle}
                  onPress={handleSubmit}
                  activeOpacity={0.8}
                >
                  <Text style={buttonText}>
                    {submitButtonText}
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Inter-Bold',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    marginBottom: 10,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    fontFamily: 'Inter-Medium',
  },
  optionalText: {
    fontSize: 12,
    color: '#888',
    fontFamily: 'Inter-Regular',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  descriptionInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    fontFamily: 'Inter-Regular',
  },
  inputError: {
    borderColor: '#ff4d4f',
  },
  errorText: {
    color: '#ff4d4f',
    fontSize: 12,
    marginTop: 4,
    fontFamily: 'Inter-Regular',
  },
  charCountContainer: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  charCount: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  privateToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  privateToggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  privacyNote: {
    fontSize: 12,
    marginBottom: 20,
    fontFamily: 'Inter-Regular',
  },
  button: {
    backgroundColor: '#8a2be2',
    borderRadius: 25,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Inter-SemiBold',
  },
});

export default FolderCreationModal;
