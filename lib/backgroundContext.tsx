'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';

interface BackgroundContextType {
  backgroundUrl: string;
  isLoaded: boolean;
  setLoaded: () => void;
  refreshBackground: () => void;
}

const BackgroundContext = createContext<BackgroundContextType | undefined>(undefined);

const BG_CACHE_KEY = 'app_background_cache';
const BG_EXPIRE_TIME = 24 * 60 * 60 * 1000; // 24小时过期

interface BackgroundCache {
  url: string;
  timestamp: number;
}

// 获取缓存的背景图片
function getCachedBackground(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const cached = localStorage.getItem(BG_CACHE_KEY);
    if (!cached) return null;

    const data: BackgroundCache = JSON.parse(cached);
    const now = Date.now();

    // 检查是否过期
    if (now - data.timestamp > BG_EXPIRE_TIME) {
      localStorage.removeItem(BG_CACHE_KEY);
      return null;
    }

    return data.url;
  } catch {
    return null;
  }
}

// 保存背景图片到缓存
function setCachedBackground(url: string): void {
  if (typeof window === 'undefined') return;

  try {
    const data: BackgroundCache = {
      url,
      timestamp: Date.now()
    };
    localStorage.setItem(BG_CACHE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to cache background:', error);
  }
}

// 获取新的随机背景图片（优化：支持低质量占位符）
function fetchNewBackground(isLowQuality: boolean = false): string {
  const timestamp = Date.now();
  // 低质量版本用于预加载
  return isLowQuality
    ? `https://loliapi.com/acg/?w=400&${timestamp}`
    : `https://loliapi.com/acg/?${timestamp}`;
}

export function BackgroundProvider({ children }: { children: ReactNode }) {
  const [backgroundUrl, setBackgroundUrl] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // 优化：只加载一次，避免双重渲染和网络竞争
    const cached = getCachedBackground();

    if (cached) {
      // 使用缓存的图片，直接显示
      setBackgroundUrl(cached);
      // 预加载验证：检查缓存是否仍然有效
      const img = new Image();
      img.onerror = () => {
        // 缓存失效，加载新图
        const newUrl = fetchNewBackground(false);
        setBackgroundUrl(newUrl);
        setCachedBackground(newUrl);
      };
      img.src = cached;
    } else {
      // 首次访问：直接加载高质量图，使用渐进式 JPEG 会自动从模糊到清晰
      const highQualityUrl = fetchNewBackground(false);

      // 使用 requestIdleCallback 延迟设置 URL，避免阻塞首次渲染
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          setBackgroundUrl(highQualityUrl);
          setCachedBackground(highQualityUrl);
        });
      } else {
        // 降级：使用 setTimeout
        setTimeout(() => {
          setBackgroundUrl(highQualityUrl);
          setCachedBackground(highQualityUrl);
        }, 100);
      }
    }
  }, []);

  const setLoaded = useCallback(() => {
    setIsLoaded(true);
  }, []);

  const refreshBackground = useCallback(() => {
    const newUrl = fetchNewBackground();
    setBackgroundUrl(newUrl);
    setCachedBackground(newUrl);
    setIsLoaded(false);
  }, []);

  return (
    <BackgroundContext.Provider value={{ backgroundUrl, isLoaded, setLoaded, refreshBackground }}>
      {children}
    </BackgroundContext.Provider>
  );
}

export function useBackground() {
  const context = useContext(BackgroundContext);
  if (context === undefined) {
    throw new Error('useBackground must be used within a BackgroundProvider');
  }
  return context;
}
