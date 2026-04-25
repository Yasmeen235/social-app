import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.html',
  styleUrls: ['./change-password.css'],
  standalone: false
})
export class ChangePassword implements OnInit {
  passwordForm!: FormGroup;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.passwordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/[A-Z]/),
        Validators.pattern(/[0-9]/),
        Validators.pattern(/[^A-Za-z0-9]/)
      ]],
      rePassword: ['', Validators.required]
    }, { validators: [this.passwordMatchValidator, this.passwordNotSameValidator] });
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const rePassword = control.get('rePassword')?.value;
    return password === rePassword ? null : { mismatch: true };
  }

  passwordNotSameValidator(control: AbstractControl): ValidationErrors | null {
    const current = control.get('currentPassword')?.value;
    const newPass = control.get('password')?.value;
    return (current && newPass && current === newPass) ? { samePassword: true } : null;
  }

  async onSubmit() {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    try {
      const vals = this.passwordForm.value;
      const payload = {
        password: vals.currentPassword,
        newPassword: vals.password
      };

      await this.api.patch('/users/change-password', payload);
      this.toastr.success('Password changed successfully! 🔐');
      this.passwordForm.reset();
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to change password. Error occurred.');
    } finally {
      this.isSubmitting = false;
    }
  }
}
