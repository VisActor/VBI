export interface LruCache<V> {
  get: (key: string) => V | undefined
  set: (key: string, value: V) => void
  delete: (key: string) => void
  clear: () => void
}

export function createLruCache<V>(maxSize: number): LruCache<V> {
  const map = new Map<string, V>()
  return {
    get(key: string): V | undefined {
      if (!map.has(key)) {
        return undefined
      }
      const value = map.get(key) as V
      map.delete(key)
      map.set(key, value)
      return value
    },
    set(key: string, value: V) {
      if (map.has(key)) {
        map.delete(key)
      } else if (map.size >= maxSize) {
        const oldest = map.keys().next().value
        if (oldest !== undefined) {
          map.delete(oldest)
        }
      }
      map.set(key, value)
    },
    delete(key: string) {
      map.delete(key)
    },
    clear() {
      map.clear()
    },
  }
}
