# Migration Guide: Unified ChiChi Context

This guide helps you migrate from the old `ChiChiContext` and `ChiChiStateContext` to the new unified `UnifiedChiChiContext`.

## Changes Overview

1. **Consolidated Contexts**: Combined `ChiChiContext` and `ChiChiStateContext` into a single `UnifiedChiChiContext`
2. **Simplified API**: Streamlined the API surface while maintaining backward compatibility
3. **Improved State Management**: Better state management with proper loading and error states
4. **Performance Optimizations**: Added memoization and reduced unnecessary re-renders

## Migration Steps

### 1. Update Imports

Replace:
```javascript
import { useChiChi } from './contexts/ChiChiContext';
import { useChiChiState } from './contexts/ChiChiStateContext';
```

With:
```javascript
import { useChiChi } from './contexts/UnifiedChiChiContext';
// useChiChiState is also available as an alias for backward compatibility
```

### 2. Update Hook Usage

#### Old Way (Separate Contexts)
```javascript
// Using ChiChiContext
const { statuses, triggerStatus } = useChiChi();

// Using ChiChiStateContext
const { mood, energy, updateState } = useChiChiState();
```

#### New Way (Unified Context)
```javascript
// Using the unified context
const { 
  // State
  statuses,
  mood, 
  energy,
  isLoading,
  error,
  
  // Actions
  addStatus, // alias: triggerStatus
  updateState,
  setMood,   // alias: updateUserMood
  addXP,
  // ... other actions
} = useChiChi(); // or useChiChiState() - both work
```

### 3. Key Changes

#### State Access
- All state is now available directly from the unified context
- Loading state: Use `isLoading` instead of `state._isLoading`
- Error state: Use `error` instead of `state._error`

#### Action Changes
- `triggerStatus` is now `addStatus` (backward compatible)
- `updateUserMood` is now `setMood` (backward compatible)
- New actions: `trackBehavior`, `unlockSecret`, `toggleSetting`

### 4. Provider Hierarchy

The provider hierarchy has been updated. The new order is:

```jsx
<UnifiedChiChiProvider>
  <AudioPlayerProvider>
    <SecretsProvider>
      <DoppelgangerProvider>
        <MischiefProvider>
          <XPProvider>
            <AppNavigator />
          </XPProvider>
        </MischiefProvider>
      </DoppelgangerProvider>
    </SecretsProvider>
  </AudioPlayerProvider>
</UnifiedChiChiProvider>
```

### 5. New Features

#### Async State Management
Use the new `useAsyncState` hook for consistent async operations:

```javascript
import { useAsyncState } from './utils/asyncState';

function MyComponent() {
  const { execute, loading, error } = useAsyncState();
  
  const handleAction = async () => {
    const { data, error } = await execute(() => someAsyncOperation());
    if (!error) {
      // Handle success
    }
  };
  
  // ...
}
```

### 6. Deprecations

The following are deprecated but still available for backward compatibility:
- `ChiChiContext`
- `ChiChiStateContext`
- `triggerStatus` (use `addStatus` instead)
- `updateUserMood` (use `setMood` instead)

### 7. Testing

After migration, test the following:
1. All state updates work as expected
2. Loading and error states are properly handled
3. Performance is improved
4. No memory leaks (check for missing cleanup in useEffect)

### 8. Troubleshooting

#### Issue: State not updating
- Ensure you're using the latest version of the context
- Check for missing dependencies in useEffect hooks

#### Issue: Duplicate state updates
- The new context batches updates, but check for multiple state setters in sequence

#### Issue: Performance problems
- Use React DevTools to identify unnecessary re-renders
- Consider using useMemo/useCallback where appropriate

## Example Migration

### Before
```javascript
function OldComponent() {
  const { statuses, triggerStatus } = useChiChi();
  const { mood, updateState } = useChiChiState();
  
  const handleStatus = (status) => {
    triggerStatus(status);
  };
  
  const handleMoodChange = (newMood) => {
    updateState({ mood: newMood });
  };
  
  // ...
}
```

### After
```javascript
function NewComponent() {
  const { 
    statuses, 
    mood, 
    addStatus, 
    setMood,
    isLoading,
    error 
  } = useChiChi();
  
  const handleStatus = (status) => {
    addStatus(status);
  };
  
  const handleMoodChange = (newMood) => {
    setMood(newMood);
  };
  
  // ...
}
```

## Next Steps

1. Update all components using the old contexts
2. Test thoroughly
3. Remove the old context files once migration is complete
4. Consider enabling strict mode to catch potential issues
