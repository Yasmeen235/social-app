import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
  standalone: false,
})
export class Login implements OnInit {
  loginForm!: FormGroup;
  isSubmitting = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private auth: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    try {
      const res = await this.api.post('/users/signin', this.loginForm.value);
      const data = res.data;

      const token = data?.token || data?.data?.token || data?.results?.token || data?.accessToken;
      const userData = data?.user || data?.data?.user || data?.results?.user || null;

      if (!token) throw new Error('No token received');

      this.auth.login(token, userData);
      this.toastr.success('Welcome back!');
      this.router.navigate(['/']);
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Invalid credentials.');
    } finally {
      this.isSubmitting = false;
    }
  }
}
