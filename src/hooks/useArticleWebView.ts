import { useState, useCallback } from 'react';
import { NexusBytesItem } from '../types/nexusBytes';

export const useArticleWebView = () => {
  const [visible, setVisible] = useState(false);
  const [currentArticle, setCurrentArticle] = useState<NexusBytesItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);

  const openArticle = useCallback((article: NexusBytesItem) => {
    setCurrentArticle(article);
    setVisible(true);
    setLoading(true);
    setProgress(0);
  }, []);

  const closeArticle = useCallback(() => {
    setVisible(false);
    setTimeout(() => {
      setCurrentArticle(null);
      setLoading(true);
      setProgress(0);
    }, 300); // Wait for animation to complete
  }, []);

  const handleLoadStart = useCallback(() => {
    setLoading(true);
    setProgress(0.1);
  }, []);

  const handleLoadProgress = useCallback((event: { nativeEvent: { progress: number } }) => {
    setProgress(Math.min(event.nativeEvent.progress, 0.95)); // Cap at 95% until fully loaded
  }, []);

  const handleLoadEnd = useCallback(() => {
    setLoading(false);
    setProgress(1);
    // Hide progress bar after a short delay
    const timer = setTimeout(() => setProgress(0), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleError = useCallback(() => {
    setLoading(false);
    // You could add error handling here, like showing a retry button
  }, []);

  return {
    visible,
    currentArticle,
    loading,
    progress,
    openArticle,
    closeArticle,
    handleLoadStart,
    handleLoadProgress,
    handleLoadEnd,
    handleError,
  };
};
