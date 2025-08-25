import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput, StyleSheet, Animated, TouchableOpacity, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';

const SearchBar = ({
  onSearch,
  onClose,
  placeholder = 'Search messages...',
  autoFocus = true,
  initialValue = '',
  style,
}) => {
  const { theme } = useTheme();
  const [query, setQuery] = useState(initialValue);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate in when mounted
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 10,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Focus the input when mounted if autoFocus is true
    if (autoFocus && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 300);
    }
  }, []);

  const handleSearch = (text) => {
    setQuery(text);
    onSearch(text);
  };

  const handleClear = () => {
    setQuery('');
    onSearch('');
    inputRef.current?.focus();
  };

  const handleClose = () => {
    // Animate out before closing
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      Keyboard.dismiss();
      onClose?.();
    });
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          backgroundColor: theme.colors.surface,
          transform: [{
            translateY: slideAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [-20, 0],
            }),
          }],
          opacity: opacityAnim,
          ...theme.shadows.sm,
          ...style,
        },
      ]}
    >
      <View style={styles.searchIcon}>
        <Ionicons 
          name="search" 
          size={20} 
          color={isFocused ? theme.colors.primary : theme.colors.textSecondary} 
        />
      </View>
      
      <TextInput
        ref={inputRef}
        style={[
          styles.input,
          { 
            color: theme.colors.text,
            backgroundColor: theme.colors.surface,
          },
        ]}
        value={query}
        onChangeText={handleSearch}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textSecondary}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="never"
        enablesReturnKeyAutomatically={true}
        selectionColor={theme.colors.primary}
      />
      
      {query ? (
        <TouchableOpacity 
          style={styles.clearButton}
          onPress={handleClear}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons 
            name="close-circle" 
            size={18} 
            color={theme.colors.textSecondary} 
          />
        </TouchableOpacity>
      ) : null}
      
      <TouchableOpacity 
        style={styles.closeButton}
        onPress={handleClose}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={[styles.closeText, { color: theme.colors.primary }]}>
          Cancel
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: 12,
    margin: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    padding: 0,
  },
  clearButton: {
    padding: 4,
    marginRight: 8,
  },
  closeButton: {
    padding: 4,
    marginLeft: 4,
  },
  closeText: {
    fontSize: 16,
    fontWeight: '500',
  },
});

export default React.memo(SearchBar);
