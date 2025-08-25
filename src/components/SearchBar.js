import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SearchBar = ({
  placeholder = 'Search...',
  onSearch,
  autoFocus = false,
  showCancel = true,
  style,
  inputStyle,
  onFocus,
  onBlur,
  initialValue = '',
}) => {
  const [query, setQuery] = useState(initialValue);
  const [isFocused, setIsFocused] = useState(false);
  const cancelOpacity = new Animated.Value(0);
  const inputRef = React.useRef(null);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  useEffect(() => {
    Animated.timing(cancelOpacity, {
      toValue: isFocused && showCancel ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [isFocused, showCancel]);

  const handleSearch = () => {
    Keyboard.dismiss();
    if (onSearch && query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleClear = () => {
    setQuery('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleCancel = () => {
    setQuery('');
    Keyboard.dismiss();
    if (onBlur) onBlur();
  };

  const handleFocus = (e) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.searchContainer, isFocused && styles.searchContainerFocused]}>
        <Ionicons 
          name="search" 
          size={20} 
          color={isFocused ? '#8a2be2' : '#999'} 
          style={styles.searchIcon} 
        />
        <TextInput
          ref={inputRef}
          style={[styles.input, inputStyle]}
          placeholder={placeholder}
          placeholderTextColor="#999"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={autoFocus}
          onFocus={handleFocus}
          onBlur={handleBlur}
          clearButtonMode="while-editing"
          enablesReturnKeyAutomatically={true}
        />
        {query ? (
          <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
            <Ionicons name="close-circle" size={18} color="#999" />
          </TouchableOpacity>
        ) : null}
      </View>
      
      <Animated.View 
        style={[
          styles.cancelButtonContainer,
          { opacity: cancelOpacity }
        ]}
      >
        <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchContainerFocused: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#8a2be2',
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    padding: 0,
    margin: 0,
    height: '100%',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      },
    }),
  },
  clearButton: {
    padding: 4,
    marginLeft: 4,
  },
  cancelButtonContainer: {
    width: 70,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    padding: 8,
  },
  cancelButtonText: {
    color: '#8a2be2',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default SearchBar;
