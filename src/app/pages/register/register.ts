import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.html',
  styleUrls: ['./register.css'],
  standalone: false
})
export class Register implements OnInit {
  registerForm!: FormGroup;
  isSubmitting = false;
  showPassword = false;
  showRePassword = false;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private router: Router,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.registerForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/[^A-Za-z0-9]/)
      ]],
      rePassword: ['', Validators.required],
      dateOfBirth: ['', Validators.required],
      gender: ['male', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const rePassword = control.get('rePassword')?.value;
    return password === rePassword ? null : { mismatch: true };
  }

  async onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    try {
      // Formatting payload to match API requirement for signup
      const values = this.registerForm.value;
      const payload = {
        name: values.name,
        email: values.email,
        password: values.password,
        rePassword: values.rePassword,
        dateOfBirth: values.dateOfBirth,
        gender: values.gender
      };

      await this.api.post('/users/signup', payload);
      this.toastr.success('Account created! Please sign in');
      this.router.navigate(['/login']);
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Registration failed.');
    } finally {
      this.isSubmitting = false;
    }
  }
}
