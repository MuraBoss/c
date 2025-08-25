# Performance Utilities

This directory contains performance optimization utilities for the ChiMMi app.

## Hooks

### `useAsync`

A custom hook to handle async operations with loading and error states.

```javascript
import useAsync from './useAsync';

const { data, error, isLoading, execute } = useAsync(fetchData, {
  initialLoading: false,
  onSuccess: (data) => console.log('Success:', data),
  onError: (error) => console.error('Error:', error)
});
```

### `useMemoizedCallback`

A memoized version of `useCallback` that tracks dependencies automatically.

```javascript
import { useMemoizedCallback } from './performance';

const handleClick = useMemoizedCallback((id) => {
  // Your callback logic here
}, [dependency1, dependency2]);
```

### `useDebouncedCallback`

A debounced version of a callback function.

```javascript
import { useDebouncedCallback } from './performance';

const handleSearch = useDebouncedCallback((query) => {
  // Your search logic here
}, 300);
```

### `useThrottledCallback`

A throttled version of a callback function.

```javascript
import { useThrottledCallback } from './performance';

const handleScroll = useThrottledCallback(() => {
  // Your scroll handling logic here
}, 100);
```

## Components

### `ErrorBoundary`

A reusable error boundary component that catches JavaScript errors in its child component tree.

```jsx
import ErrorBoundary from '../components/ErrorBoundary';

<ErrorBoundary 
  fallbackText="Something went wrong with this component"
  retryText="Try Again"
  showDetails={__DEV__}
  onRetry={handleRetry}
>
  <YourComponent />
</ErrorBoundary>
```

## Best Practices

1. **Memoization**
   - Use `useMemo` for expensive calculations
   - Use `useCallback` for callbacks passed to child components
   - Use `React.memo` for pure functional components

2. **Rendering**
   - Avoid inline function definitions in JSX
   - Use the `key` prop effectively in lists
   - Split large components into smaller ones

3. **State Management**
   - Keep state as local as possible
   - Lift state up when needed
   - Use context for global state

4. **Performance Monitoring**
   - Use the `useRenderLogger` hook to debug unnecessary re-renders
   - Profile your app with React DevTools
   - Monitor performance with the React Profiler

## Example Usage

```jsx
import React, { useState } from 'react';
import { View, Text, TextInput, FlatList } from 'react-native';
import { useAsync, useDebouncedCallback } from '../utils';
import ErrorBoundary from '../components/ErrorBoundary';

const SearchComponent = () => {
  const [query, setQuery] = useState('');
  
  const { data: results, isLoading, error, execute: search } = useAsync(
    async (searchQuery) => {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
      return response.json();
    },
    { initialLoading: false }
  );
  
  const debouncedSearch = useDebouncedCallback(search, 300);
  
  const handleSearch = (text) => {
    setQuery(text);
    if (text.length > 2) {
      debouncedSearch(text);
    }
  };
  
  return (
    <ErrorBoundary fallbackText="Search is currently unavailable">
      <View>
        <TextInput
          value={query}
          onChangeText={handleSearch}
          placeholder="Search..."
        />
        
        {isLoading && <Text>Loading...</Text>}
        
        {error && <Text>Error: {error.message}</Text>}
        
        <FlatList
          data={results || []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Text>{item.name}</Text>
          )}
        />
      </View>
    </ErrorBoundary>
  );
};

export default SearchComponent;
```
