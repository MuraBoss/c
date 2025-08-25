import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const CallButton = ({ type = 'audio', onPress, size = 32 }) => {
  const { colors } = useTheme();
  
  const iconName = type === 'audio' ? 'call' : 'videocam';
  const buttonStyle = [
    styles.button,
    { 
      backgroundColor: colors.primary,
      width: size,
      height: size,
      borderRadius: size / 2,
    },
  ];

  return (
    <TouchableOpacity 
      style={buttonStyle} 
      onPress={onPress}
      accessibilityLabel={type === 'audio' ? 'Voice Call' : 'Video Call'}
    >
      <Ionicons 
        name={iconName} 
        size={size * 0.6} 
        color="white" 
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
});

export default CallButton;
