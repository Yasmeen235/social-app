import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
    providedIn: 'root'
})
export class AuthGuard implements CanActivate {

    constructor(
        private authService: AuthService,
        private router: Router,
        @Inject(PLATFORM_ID) private platformId: Object
    ) { }

    canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
        // Bypass redirect on the server so we don't force a login redirect during SSR 
        if (!isPlatformBrowser(this.platformId)) {
            return true;
        }

        const token = this.authService.token;
        if (!token || token === 'undefined' || token === 'null') {
            this.router.navigate(['/login']);
            return false;
        }
        return true;
    }
}
