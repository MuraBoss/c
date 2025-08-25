import { logEvent } from './analytics';

const metrics = new Map();
const marks = new Map();
const measures = new Map();

/**
 * Performance monitoring utility for tracking and logging performance metrics
 */
class PerformanceMonitor {
  /**
   * Start tracking a performance metric
   * @param {string} name - The name of the metric
   * @returns {string} - Unique ID for this metric instance
   */
  static start(name) {
    const id = `${name}_${Date.now()}`;
    marks.set(id, {
      name,
      startTime: performance.now(),
      startTimeHR: process.hrtime(),
    });
    return id;
  }

  /**
   * Stop tracking a performance metric
   * @param {string} id - The ID returned from start()
   * @param {Object} metadata - Additional metadata to include with the metric
   * @returns {Object} - The performance measurement
   */
  static stop(id, metadata = {}) {
    const mark = marks.get(id);
    if (!mark) return null;

    const endTime = performance.now();
    const duration = endTime - mark.startTime;
    
    // Calculate high-resolution duration
    const hrend = process.hrtime(mark.startTimeHR);
    const hrDuration = hrend[0] * 1000 + hrend[1] / 1000000; // Convert to ms

    const measurement = {
      ...mark,
      id,
      endTime,
      duration,
      hrDuration,
      timestamp: new Date().toISOString(),
      ...metadata,
    };

    // Store the measurement
    measures.set(id, measurement);
    
    // Update aggregated metrics
    this.updateMetrics(mark.name, measurement);
    
    // Clean up
    marks.delete(id);
    
    return measurement;
  }

  /**
   * Update aggregated metrics for a given name
   * @private
   */
  static updateMetrics(name, measurement) {
    if (!metrics.has(name)) {
      metrics.set(name, {
        name,
        count: 0,
        totalDuration: 0,
        minDuration: Infinity,
        maxDuration: 0,
        avgDuration: 0,
        lastUpdated: new Date().toISOString(),
      });
    }

    const metric = metrics.get(name);
    metric.count++;
    metric.totalDuration += measurement.duration;
    metric.minDuration = Math.min(metric.minDuration, measurement.duration);
    metric.maxDuration = Math.max(metric.maxDuration, measurement.duration);
    metric.avgDuration = metric.totalDuration / metric.count;
    metric.lastUpdated = new Date().toISOString();
  }

  /**
   * Get performance metrics for a specific name or all metrics
   * @param {string} [name] - The name of the metric to retrieve
   * @returns {Object|Map} - The requested metric(s)
   */
  static getMetrics(name) {
    if (name) {
      return metrics.get(name);
    }
    return new Map(metrics);
  }

  /**
   * Log performance metrics to analytics
   * @param {string} name - The name of the metric to log
   */
  static logToAnalytics(name) {
    const metric = this.getMetrics(name);
    if (!metric) return;

    logEvent('performance_metric', {
      metric_name: name,
      duration_avg: metric.avgDuration,
      duration_min: metric.minDuration,
      duration_max: metric.maxDuration,
      sample_count: metric.count,
      last_updated: metric.lastUpdated,
    });
  }

  /**
   * Track a function's execution time
   * @param {Function} fn - The function to measure
   * @param {string} name - The name of the measurement
   * @param {Object} [options] - Options
   * @param {boolean} [options.logToAnalytics=false] - Whether to log to analytics
   * @param {Object} [options.context] - Additional context for the measurement
   * @returns {Function} - Wrapped function with performance measurement
   */
  static measureFunction(fn, name, { logToAnalytics = false, context = {} } = {}) {
    return async (...args) => {
      const id = this.start(name);
      try {
        const result = await fn(...args);
        const measurement = this.stop(id, {
          ...context,
          success: true,
        });
        
        if (logToAnalytics) {
          this.logToAnalytics(name);
        }
        
        return result;
      } catch (error) {
        this.stop(id, {
          ...context,
          success: false,
          error: error.message,
        });
        throw error;
      }
    };
  }

  /**
   * Reset all performance metrics
   */
  static reset() {
    metrics.clear();
    marks.clear();
    measures.clear();
  }
}

export default PerformanceMonitor;
