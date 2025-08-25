import React, { memo, useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  Keyboard,
  TextInputProps,
  ViewStyle,
  NativeSyntheticEvent,
  TextInputSubmitEditingEventData,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

// Types
interface SearchBarProps extends TextInputProps {
  onSearch: (query: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onClear?: () => void;
  placeholder?: string;
  loading?: boolean;
  style?: ViewStyle;
  inputStyle?: ViewStyle;
  debounceTime?: number;
  showCancelButton?: boolean;
  autoFocus?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  returnKeyType?: 'search' | 'done' | 'go' | 'next' | 'send';
  onSubmitEditing?: (e: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => void;
}

const SEARCH_ICON_SIZE = 20;
const CANCEL_BUTTON_WIDTH = 80;
const ANIMATION_DURATION = 200;

const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  onFocus,
  onBlur,
  onClear,
  placeholder = 'Search articles...',
  loading = false,
  style,
  inputStyle,
  debounceTime = 300,
  showCancelButton = true,
  autoFocus = false,
  autoCapitalize = 'none',
  autoCorrect = false,
  returnKeyType = 'search',
  onSubmitEditing,
  ...rest
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const cancelButtonWidth = useRef(new Animated.Value(0)).current;
  const cancelButtonOpacity = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  // Handle search with debounce
  useEffect(() => {
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    if (query.trim() === '') {
      onSearch('');
      return;
    }

    debounceTimeout.current = setTimeout(() => {
      onSearch(query);
    }, debounceTime);

    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [query, debounceTime, onSearch]);

  // Animate cancel button
  useEffect(() => {
    if (isFocused && showCancelButton) {
      Animated.parallel([
        Animated.timing(cancelButtonWidth, {
          toValue: CANCEL_BUTTON_WIDTH,
          duration: ANIMATION_DURATION,
          useNativeDriver: false,
        }),
        Animated.timing(cancelButtonOpacity, {
          toValue: 1,
          duration: ANIMATION_DURATION,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(cancelButtonWidth, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          useNativeDriver: false,
        }),
        Animated.timing(cancelButtonOpacity, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [isFocused, showCancelButton, cancelButtonWidth, cancelButtonOpacity]);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    if (onFocus) onFocus();
  }, [onFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    if (onBlur) onBlur();
  }, [onBlur]);

  const handleClear = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setQuery('');
    if (onClear) onClear();
    if (onSearch) onSearch('');
  }, [onClear, onSearch]);

  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setQuery('');
    Keyboard.dismiss();
    if (onClear) onClear();
    if (onSearch) onSearch('');
  }, [onClear, onSearch]);

  const handleSubmitEditing = useCallback(
    (e: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => {
      if (onSubmitEditing) {
        onSubmitEditing(e);
      }
      Keyboard.dismiss();
    },
    [onSubmitEditing]
  );

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.searchContainer, isFocused && styles.searchContainerFocused]}>
        <Ionicons
          name="search"
          size={SEARCH_ICON_SIZE}
          color={isFocused ? '#8b5cf6' : '#9ca3af'}
          style={styles.searchIcon}
        />

        <TextInput
          ref={inputRef}
          style={[styles.input, inputStyle]}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          value={query}
          onChangeText={setQuery}
          onFocus={handleFocus}
          onBlur={handleBlur}
          autoFocus={autoFocus}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          returnKeyType={returnKeyType}
          onSubmitEditing={handleSubmitEditing}
          clearButtonMode="never"
          underlineColorAndroid="transparent"
          {...rest}
        />

        {(query.length > 0 || loading) && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClear}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={loading ? 'refresh' : 'close-circle'}
              size={18}
              color="#9ca3af"
              style={loading ? styles.loadingIcon : undefined}
            />
          </TouchableOpacity>
        )}
      </View>

      {showCancelButton && (
        <Animated.View
          style={[
            styles.cancelButtonContainer,
            {
              width: cancelButtonWidth,
              opacity: cancelButtonOpacity,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleCancel}
            activeOpacity={0.7}
          >
            <Animated.Text style={styles.cancelButtonText}>Cancel</Animated.Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  searchContainerFocused: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#1f2937',
    padding: 0,
    ...Platform.select({
      ios: {
        paddingVertical: 10,
      },
      android: {
        paddingVertical: 0,
        paddingTop: 0,
        paddingBottom: 0,
        textAlignVertical: 'center',
      },
    }),
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  loadingIcon: {
    transform: [{ rotate: '0deg' }],
  },
  cancelButtonContainer: {
    overflow: 'hidden',
    height: '100%',
    justifyContent: 'center',
  },
  cancelButton: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#8b5cf6',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
});

export default memo(SearchBar);
