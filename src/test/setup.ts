import '@testing-library/jest-dom';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function ensureStorage(name: 'localStorage' | 'sessionStorage') {
  if (typeof window === 'undefined') return;
  try {
    const existing = window[name];
    if (
      existing &&
      typeof existing.getItem === 'function' &&
      typeof existing.setItem === 'function' &&
      typeof existing.removeItem === 'function'
    ) {
      return;
    }
  } catch {
    // Storage natif indisponible (ex. Node 22+ sans --localstorage-file)
  }
  const polyfill = createMemoryStorage();
  Object.defineProperty(window, name, {
    writable: true,
    configurable: true,
    value: polyfill,
  });
  Object.defineProperty(globalThis, name, {
    writable: true,
    configurable: true,
    value: polyfill,
  });
}

ensureStorage('localStorage');
ensureStorage('sessionStorage');

if (typeof window !== 'undefined' && !('IntersectionObserver' in window)) {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin = '';
    readonly scrollMargin = '';
    readonly thresholds: ReadonlyArray<number> = [];
    disconnect(): void {}
    observe(): void {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
    unobserve(): void {}
  }
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: MockIntersectionObserver,
  });
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: MockIntersectionObserver,
  });
}
