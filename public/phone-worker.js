// Web Worker 用于批量生成手机号，避免阻塞主线程

// 快速随机数生成
function fastRandom(max) {
  return Math.floor(Math.random() * max);
}

// 生成单个随机数字
function randomDigit() {
  return String(fastRandom(10));
}

// 生成手机号的核心逻辑（从 lib/phoneData.ts 复制）
function generatePhoneNumbers(country, count) {
  const results = [];
  const { pattern, prefixes } = country.rule;
  const xRegex = /X/g;

  for (let i = 0; i < count; i++) {
    let number;

    if (prefixes && prefixes.length > 0) {
      const prefix = prefixes[fastRandom(prefixes.length)];
      let prefixIndex = 0;

      number = pattern.replace(xRegex, () => {
        if (prefixIndex < prefix.length) {
          return prefix[prefixIndex++];
        }
        return randomDigit();
      });
    } else {
      number = pattern.replace(xRegex, randomDigit);
    }

    results.push(`${country.code} ${number}`);

    // 每生成 1000 个号码，发送进度更新
    if ((i + 1) % 1000 === 0) {
      self.postMessage({
        type: 'progress',
        progress: Math.floor(((i + 1) / count) * 100),
        generated: i + 1,
        total: count
      });
    }
  }

  return results;
}

// 监听主线程消息
self.addEventListener('message', (e) => {
  const { type, country, count } = e.data;

  if (type === 'generate') {
    try {
      const startTime = performance.now();
      const numbers = generatePhoneNumbers(country, count);
      const endTime = performance.now();

      self.postMessage({
        type: 'complete',
        numbers,
        time: Math.round(endTime - startTime)
      });
    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error.message
      });
    }
  }
});
