import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class CacheService {
    private cache = new Map<string, { data: any, expiresAt: number }>();
    private readonly DEFAULT_TTL = 60 * 1000; // 60 seconds

    setCache(key: string, data: any, ttl: number = this.DEFAULT_TTL) {
        this.cache.set(key, { data, expiresAt: Date.now() + ttl });
    }

    getCache(key: string): any | null {
        const entry = this.cache.get(key);
        if (!entry) return null;
        if (Date.now() > entry.expiresAt) {
            this.cache.delete(key);
            return null;
        }
        return entry.data;
    }

    clearCache(key?: string) {
        if (key) {
            this.cache.delete(key);
        } else {
            this.cache.clear();
        }
    }
}
