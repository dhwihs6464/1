// 性能监控工具 - 用于验证优化效果

export class PerformanceMonitor {
  private static marks = new Map<string, number>();

  // 开始性能标记
  static start(label: string): void {
    if (typeof performance === 'undefined') return;
    this.marks.set(label, performance.now());
  }

  // 结束性能标记并返回耗时
  static end(label: string): number {
    if (typeof performance === 'undefined') return 0;

    const startTime = this.marks.get(label);
    if (!startTime) {
      console.warn(`Performance mark "${label}" not found`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.marks.delete(label);

    // 开发环境下输出性能日志
    if (process.env.NODE_ENV === 'development') {
      const color = duration < 16 ? 'green' : duration < 50 ? 'orange' : 'red';
      console.log(
        `%c⚡ ${label}: ${duration.toFixed(2)}ms`,
        `color: ${color}; font-weight: bold`
      );
    }

    return duration;
  }

  // 测量函数执行时间
  static async measure<T>(
    label: string,
    fn: () => T | Promise<T>
  ): Promise<{ result: T; duration: number }> {
    this.start(label);
    const result = await fn();
    const duration = this.end(label);
    return { result, duration };
  }

  // 获取页面性能指标
  static getPageMetrics() {
    if (typeof window === 'undefined' || !('performance' in window)) {
      return null;
    }

    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const paint = performance.getEntriesByType('paint');

    return {
      // Time to First Byte
      ttfb: navigation.responseStart - navigation.requestStart,

      // DOM 加载完成
      domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,

      // 页面完全加载
      loadComplete: navigation.loadEventEnd - navigation.loadEventStart,

      // First Paint
      fp: paint.find(entry => entry.name === 'first-paint')?.startTime || 0,

      // First Contentful Paint
      fcp: paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0,

      // 总体加载时间
      total: navigation.loadEventEnd - navigation.fetchStart
    };
  }

  // 监控组件渲染次数
  static createRenderCounter(componentName: string) {
    let count = 0;

    return () => {
      count++;
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 ${componentName} rendered ${count} times`);
      }
      return count;
    };
  }

  // 检测内存使用（仅 Chrome）
  static getMemoryUsage() {
    if (typeof performance === 'undefined' || !('memory' in performance)) {
      return null;
    }

    const memory = (performance as any).memory;
    return {
      usedJSHeapSize: (memory.usedJSHeapSize / 1048576).toFixed(2) + ' MB',
      totalJSHeapSize: (memory.totalJSHeapSize / 1048576).toFixed(2) + ' MB',
      jsHeapSizeLimit: (memory.jsHeapSizeLimit / 1048576).toFixed(2) + ' MB'
    };
  }

  // 输出性能报告
  static report() {
    if (typeof window === 'undefined') return;

    console.group('📊 Performance Report');

    const metrics = this.getPageMetrics();
    if (metrics) {
      console.table({
        'TTFB': `${metrics.ttfb.toFixed(2)}ms`,
        'FCP': `${metrics.fcp.toFixed(2)}ms`,
        'DOM Content Loaded': `${metrics.domContentLoaded.toFixed(2)}ms`,
        'Total Load Time': `${metrics.total.toFixed(2)}ms`
      });
    }

    const memory = this.getMemoryUsage();
    if (memory) {
      console.log('💾 Memory Usage:', memory);
    }

    console.groupEnd();
  }
}

// 自动在页面加载完成时输出报告
if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    setTimeout(() => PerformanceMonitor.report(), 1000);
  });
}
