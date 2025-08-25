# ChiMMi Coding Standards

## Naming Conventions

### 1. Variables and Constants
- Use `camelCase` for variables and constants
- Use `PascalCase` for components and classes
- Use `UPPER_SNAKE_CASE` for constants that represent configuration values
- Use descriptive names that indicate purpose, not type

### 2. Functions
- Use `camelCase` for function names
- Use verbs for function names (e.g., `fetchData`, `handleClick`)
- Prefix boolean-returning functions with `is`, `has`, `can`, etc.
- Prefix event handlers with `handle` (e.g., `handleSubmit`)

### 3. State and Hooks
- Use `use` prefix for custom hooks
- Use `useState` for simple state
- Use `useReducer` for complex state logic
- Prefix state setters with `set` (e.g., `setUser`)
- Use `useCallback` for memoized callbacks
- Use `useMemo` for expensive calculations

### 4. Components
- Use `PascalCase` for component names
- Match file names to component names
- Use `.jsx` for components with JSX
- Use `.js` for utility files

### 5. Props
- Use `camelCase` for prop names
- Use descriptive prop names
- Use prop types or TypeScript for type checking
- Destructure props at the top of the component

### 6. Context
- Suffix context with `Context` (e.g., `UserContext`)
- Prefix context provider with `Provider` (e.g., `UserProvider`)
- Use `use` prefix for context hooks (e.g., `useUser`)

### 7. Files and Folders
- Use `kebab-case` for file and folder names
- Group related files in feature folders
- Use `index.js` for the main export of a folder
- Keep test files next to the code they test

## Error Handling

### 1. Error Boundaries
- Create error boundaries for route components
- Log errors to an error tracking service
- Show user-friendly error messages
- Provide recovery options when possible

### 2. Error Messages
- Use clear, actionable error messages
- Include relevant context in error messages
- Log detailed errors to the console in development
- Sanitize error messages in production

## Performance

### 1. Memoization
- Use `React.memo` for pure components
- Use `useCallback` for callback functions
- Use `useMemo` for expensive calculations
- Avoid inline functions in JSX

### 2. Re-renders
- Avoid unnecessary state updates
- Use `React.memo` to prevent unnecessary re-renders
- Split large components into smaller ones
- Use the `key` prop effectively

## Code Organization

### 1. Imports
- Group imports by type (external, internal)
- Sort imports alphabetically
- Use absolute imports when possible
- Remove unused imports

### 2. Exports
- Use named exports for utilities
- Use default exports for components
- Document public API with JSDoc

## Best Practices

### 1. State Management
- Keep state as local as possible
- Lift state up when needed
- Use context for global state
- Consider using a state management library for complex state

### 2. Effects
- Specify all dependencies in the dependency array
- Clean up side effects
- Avoid using the effect dependency array as a way to control when effects run

### 3. Testing
- Write unit tests for utilities
- Write integration tests for components
- Test edge cases and error states
- Use snapshot testing sparingly

## Documentation

### 1. JSDoc
- Document all public APIs
- Include parameter and return types
- Add examples when helpful
- Keep documentation up to date

### 2. Comments
- Use comments to explain why, not what
- Keep comments up to date
- Remove commented-out code
- Use TODO comments for future work

## Accessibility

### 1. Semantic HTML
- Use semantic HTML elements
- Add ARIA attributes when needed
- Ensure keyboard navigation works
- Test with screen readers

### 2. Focus Management
- Manage focus for modals and dialogs
- Ensure focus is visible
- Handle focus when content changes
- Test keyboard navigation

## Security

### 1. Input Validation
- Validate all user input
- Sanitize data before rendering
- Use parameterized queries for database operations
- Escape user input in templates

### 2. Authentication
- Use secure authentication methods
- Store tokens securely
- Implement proper session management
- Use HTTPS in production

## Performance Monitoring

### 1. Metrics
- Track page load times
- Monitor API response times
- Log JavaScript errors
- Track user interactions

### 2. Optimization
- Lazy load components
- Optimize images and assets
- Minify and bundle JavaScript
- Use code splitting

## Continuous Integration

### 1. Testing
- Run tests on every commit
- Enforce code coverage thresholds
- Run linters and formatters
- Automate dependency updates

### 2. Deployment
- Use feature flags
- Implement A/B testing
- Monitor production errors
- Roll back if needed
