// 优化的域名搜索 - 使用预索引提升性能

import { DOMAINS } from './domains';

// 创建域名索引（按首字母分组）
const domainIndex = new Map<string, string[]>();

// 初始化索引（只在模块加载时执行一次）
function initializeIndex() {
  if (domainIndex.size > 0) return; // 已初始化

  DOMAINS.forEach(domain => {
    const firstChar = domain.charAt(0).toLowerCase();
    if (!domainIndex.has(firstChar)) {
      domainIndex.set(firstChar, []);
    }
    domainIndex.get(firstChar)!.push(domain);
  });
}

// 优化的搜索函数
export function searchDomains(query: string): string[] {
  if (!query || query.trim() === '') return DOMAINS;

  // 确保索引已初始化
  initializeIndex();

  const lowerQuery = query.toLowerCase().trim();

  // 策略1: 如果查询以字母开头，只搜索该字母组的域名
  const firstChar = lowerQuery.charAt(0);
  if (/[a-z]/.test(firstChar)) {
    const group = domainIndex.get(firstChar);
    if (group) {
      return group.filter(domain => domain.includes(lowerQuery));
    }
  }

  // 策略2: 查询以数字或特殊字符开头，全局搜索
  return DOMAINS.filter(domain => domain.includes(lowerQuery));
}

// 获取所有域名（用于兼容）
export function getAllDomains(): string[] {
  return DOMAINS;
}

// 获取域名数量
export function getDomainCount(): number {
  return DOMAINS.length;
}
