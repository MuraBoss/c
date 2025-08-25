# Chat Components Documentation

## Overview
This document provides detailed information about the chat-related components in the ChiMMi app, including their usage, props, and implementation details.

## Table of Contents
1. [LinkPreview](#linkpreview)
2. [SearchBar](#searchbar)
3. [SearchResults](#searchresults)
4. [String Utilities](#string-utilities)
5. [Theming](#theming)
6. [Testing](#testing)

## LinkPreview

Displays a rich preview of a URL with title, description, and image.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `url` | string | Yes | The URL to generate a preview for |
| `onLoad` | function | No | Callback when preview is loaded |
| `onError` | function | No | Callback when there's an error loading the preview |
| `style` | object | No | Custom styles for the container |

### Usage

```jsx
<LinkPreview 
  url="https://example.com"
  onLoad={() => console.log('Preview loaded')}
  onError={(error) => console.error('Preview error:', error)}
/>
```

## SearchBar

A customizable search bar with debounced search functionality.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onSearch` | function | Yes | Callback when search text changes |
| `onClose` | function | Yes | Callback when close button is pressed |
| `placeholder` | string | No | Placeholder text (default: 'Search messages...') |
| `autoFocus` | boolean | No | Whether to focus the input on mount (default: true) |
| `initialValue` | string | No | Initial search query |
| `style` | object | No | Custom styles for the container |

### Usage

```jsx
const [searchQuery, setSearchQuery] = useState('');

<SearchBar
  onSearch={setSearchQuery}
  onClose={() => setSearchQuery('')}
  placeholder="Search messages..."
  autoFocus={true}
/>
```

## SearchResults

Displays search results with highlighting and navigation.

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `results` | array | Yes | Array of message objects |
| `query` | string | Yes | The current search query |
| `onSelect` | function | Yes | Callback when a result is selected |
| `onClose` | function | Yes | Callback when results are closed |
| `loading` | boolean | No | Whether results are loading |
| `hasMore` | boolean | No | Whether there are more results to load |
| `onLoadMore` | function | No | Callback to load more results |
| `currentUserId` | string | No | ID of the current user for highlighting |

### Usage

```jsx
<SearchResults
  results={searchResults}
  query={searchQuery}
  onSelect={handleSelectMessage}
  onClose={handleCloseSearch}
  loading={isLoading}
  currentUserId={currentUser?.uid}
/>
```

## String Utilities

Utility functions for string manipulation in chat messages.

### `extractUrls(text: string): string[]`
Extracts URLs from text.

### `truncateText(text: string, maxLength: number = 100): string`
Truncates text to a specified length.

### `formatTimeAgo(timestamp: Date | string | number): string`
Formats a timestamp as a relative time string.

### `hasUrl(text: string): boolean`
Checks if text contains a URL.

### `getDomainFromUrl(url: string): string`
Extracts the domain from a URL.

## Theming

All components support theming through the `ThemeProvider`. The following theme properties are used:

```js
{
  colors: {
    primary: '#8a2be2',      // Primary brand color
    background: '#121212',   // Background color
    surface: '#1e1e1e',      // Surface color for cards
    text: '#f0f0f0',         // Primary text color
    textSecondary: '#a0a0a0', // Secondary text color
    border: '#2a2a2a',       // Border color
    error: '#ff4444',        // Error color
    searchHighlight: 'rgba(138, 43, 226, 0.2)' // Highlight color for search matches
  },
  spacing: {
    small: 8,
    medium: 16,
    large: 24,
  },
  typography: {
    // Typography styles
  }
}
```

## Testing

### Running Tests

```bash
npm test
```

### Test Coverage

To generate a test coverage report:

```bash
npm test -- --coverage
```

### Testing Guidelines

1. **Component Tests**: Test rendering, props, and user interactions
2. **Utility Functions**: Test all edge cases and error conditions
3. **Snapshot Tests**: Use for UI components to detect unexpected changes
4. **Mocking**: Use mocks for API calls and external dependencies

### Example Test

```javascript
describe('LinkPreview', () => {
  it('renders loading state', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <LinkPreview url="https://example.com" />
      </ThemeProvider>
    );
    expect(getByTestId('link-preview-loading')).toBeTruthy();
  });
});
```

## Best Practices

1. **Performance**: Use `React.memo` for components that don't need to re-render often
2. **Accessibility**: Ensure all interactive elements are accessible
3. **Error Handling**: Handle all possible error states gracefully
4. **Type Safety**: Use PropTypes or TypeScript for prop validation
5. **Documentation**: Keep documentation up to date with component changes
