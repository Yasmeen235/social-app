import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private tokenSubject = new BehaviorSubject<string | null>(null);
    private userSubject = new BehaviorSubject<any | null>(null);

    token$ = this.tokenSubject.asObservable();
    user$ = this.userSubject.asObservable();

    constructor() {
        if (typeof window !== 'undefined') {
            const storedToken = localStorage.getItem('token');
            if (storedToken && storedToken !== 'undefined' && storedToken !== 'null') {
                this.tokenSubject.next(storedToken);
            }

            try {
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    this.userSubject.next(JSON.parse(storedUser));
                }
            } catch (e) {
                // Handle parser error
            }
        }
    }

    get token(): string | null {
        return this.tokenSubject.value;
    }

    get user(): any | null {
        return this.userSubject.value;
    }

    login(tokenValue: string, userData: any) {
        if (typeof window !== 'undefined') {
            localStorage.setItem('token', tokenValue);
            if (userData) {
                localStorage.setItem('user', JSON.stringify(userData));
            }
        }
        this.tokenSubject.next(tokenValue);
        this.userSubject.next(userData);
    }

    logout() {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        this.tokenSubject.next(null);
        this.userSubject.next(null);
    }

    updateUser(userData: any) {
        const updated = { ...this.user, ...userData };
        if (typeof window !== 'undefined') {
            localStorage.setItem('user', JSON.stringify(updated));
        }
        this.userSubject.next(updated);
    }
}
