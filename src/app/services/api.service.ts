import { Injectable } from '@angular/core';
import axios, { AxiosInstance } from 'axios';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  public http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      baseURL: 'https://route-posts.routemisr.com',
    });

    // Auto-attach token to every request
    this.http.interceptors.request.use((config) => {
      // we check for window inside to avoid SSR issues if ever
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token && token !== 'undefined' && token !== 'null') {
          config.headers['token'] = token;
        }
      }
      return config;
    });

    // Log errors for debugging
    this.http.interceptors.response.use(
      (res) => res,
      (err) => {
        console.error('[API Error]', err?.config?.url, err?.response?.status, err?.response?.data);
        return Promise.reject(err);
      }
    );
  }

  get(url: string, config?: any) {
    return this.http.get(url, config);
  }

  post(url: string, data?: any, config?: any) {
    return this.http.post(url, data, config);
  }

  put(url: string, data?: any, config?: any) {
    return this.http.put(url, data, config);
  }

  delete(url: string, config?: any) {
    return this.http.delete(url, config);
  }

  patch(url: string, data?: any, config?: any) {
    return this.http.patch(url, data, config);
  }
}
