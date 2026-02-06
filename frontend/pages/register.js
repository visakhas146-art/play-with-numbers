import { useState } from 'react';
import Router from 'next/router';
import { registerUser } from '../api';
import { useToast, ToastContainer } from '../hooks/useToast';

function validatePassword(pwd) {
  const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
  return regex.test(pwd);
}

function validateEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

function validatePhone(phone) {
  return /^\+?[0-9]{10}$/.test(phone);
}

function getPasswordStrength(pwd) {
  return {
    hasLength: pwd.length >= 8,
    hasUpper: /[A-Z]/.test(pwd),
    hasDigit: /\d/.test(pwd),
    hasSpecial: /[!@#$%^&*]/.test(pwd)
  };
}

export default function Register(){
  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', birthdate:'', phone:'', password:'', confirmPassword:'' });
  const [file, setFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pwdStrength, setPwdStrength] = useState({ hasLength: false, hasUpper: false, hasDigit: false, hasSpecial: false });
  const { toasts, showToast } = useToast();

  function validateField(name, value) {
    const errors = { ...fieldErrors };
    switch(name) {
      case 'firstName':
        if (!value.trim()) errors.firstName = 'First name is required';
        else delete errors.firstName;
        break;
      case 'lastName':
        if (!value.trim()) errors.lastName = 'Last name is required';
        else delete errors.lastName;
        break;
      case 'email':
        if (!value.trim()) errors.email = 'Email is required';
        else if (!validateEmail(value)) errors.email = 'Invalid email format';
        else delete errors.email;
        break;
      case 'password':
        if (!value) errors.password = 'Password is required';
        else if (!validatePassword(value)) errors.password = 'Password must have 8+ chars, 1 uppercase, 1 digit, 1 special';
        else delete errors.password;
        break;
      case 'confirmPassword':
        if (!value) errors.confirmPassword = 'Confirm password is required';
        else if (value !== form.password) errors.confirmPassword = 'Passwords do not match';
        else delete errors.confirmPassword;
        break;
      case 'phone':
        if (value && !validatePhone(value)) errors.phone = 'Phone must be 10 digits (e.g., +1234567890)';
        else delete errors.phone;
        break;
      case 'birthdate':
        if (value && isNaN(new Date(value))) errors.birthdate = 'Invalid date';
        else delete errors.birthdate;
        break;
      default:
        break;
    }
    setFieldErrors(errors);
    return errors;
  }

  function onChange(e){ 
    const {name, value} = e.target;
    setForm({...form, [name]: value});
    validateField(name, value);
    if (name === 'password') {
      setPwdStrength(getPasswordStrength(value));
    }
    if (name === 'confirmPassword' && form.password) {
      validateField('confirmPassword', value);
    }
  }

  const isFormValid = form.firstName && form.lastName && form.email && validatePassword(form.password) && form.confirmPassword === form.password && !Object.keys(fieldErrors).length;

  async function submit(e){
    e.preventDefault();
    setIsLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k,v])=>{ if(k !== 'confirmPassword') fd.append(k,v); });
    if (file) fd.append('profile_pic', file);
    try {
      await registerUser(fd);
      showToast('Registration successful! Please login.', 'success');
      setTimeout(() => Router.push('/login'), 500);
    } catch (error) {
      showToast(error.response?.data?.error || 'Failed', 'error');
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Create Account</h2>
        <form onSubmit={submit} autoComplete="off">
          {/* hidden fields to reduce browser autofill behavior */}
          <input type="text" name="fake-username" autoComplete="username" style={{position:'absolute', left:'-9999px', top:'-9999px'}} />
          <input type="password" name="fake-password" autoComplete="new-password" style={{position:'absolute', left:'-9999px', top:'-9999px'}} />
          
          <div className="form-group">
            <label htmlFor="firstName">First Name <span style={{color:'#e74c3c'}}>*</span></label>
            <input id="firstName" name="firstName" placeholder="Enter first name" value={form.firstName} onChange={onChange} required autoComplete="given-name" />
            {fieldErrors.firstName && <div className="field-error">{fieldErrors.firstName}</div>}
          </div>
          
          <div className="form-group">
            <label htmlFor="lastName">Last Name <span style={{color:'#e74c3c'}}>*</span></label>
            <input id="lastName" name="lastName" placeholder="Enter last name" value={form.lastName} onChange={onChange} required autoComplete="family-name" />
            {fieldErrors.lastName && <div className="field-error">{fieldErrors.lastName}</div>}
          </div>
          
          <div className="form-group">
            <label htmlFor="email">Email <span style={{color:'#e74c3c'}}>*</span></label>
            <input id="email" name="email" type="email" placeholder="Enter email" value={form.email} onChange={onChange} required autoComplete="email" />
            {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
          </div>
          
          <div className="form-group">
            <label htmlFor="birthdate">DOB</label>
            <input id="birthdate" name="birthdate" type="date" value={form.birthdate} onChange={onChange} autoComplete="bday" />
            {fieldErrors.birthdate && <div className="field-error">{fieldErrors.birthdate}</div>}
          </div>
          
          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input id="phone" name="phone" placeholder="+1234567890" value={form.phone} onChange={onChange} autoComplete="tel" />
            {fieldErrors.phone && <div className="field-error">{fieldErrors.phone}</div>}
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password <span style={{color:'#e74c3c'}}>*</span></label>
            <div className="password-input-wrapper">
              <input id="password" name="password" type={showPassword ? "text" : "password"} placeholder="Enter password" value={form.password} onChange={onChange} required autoComplete="new-password" />
              <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                )}
              </button>
            </div>
            {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
            {form.password && (
              <div className="pwd-conditions">
                <div className={`condition ${pwdStrength.hasLength ? 'met' : ''}`}>✓ At least 8 characters</div>
                <div className={`condition ${pwdStrength.hasUpper ? 'met' : ''}`}>✓ One uppercase letter</div>
                <div className={`condition ${pwdStrength.hasDigit ? 'met' : ''}`}>✓ One digit</div>
                <div className={`condition ${pwdStrength.hasSpecial ? 'met' : ''}`}>✓ One special character (!@#$%^&*)</div>
              </div>
            )}
          </div>
          
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password <span style={{color:'#e74c3c'}}>*</span></label>
            <div className="password-input-wrapper">
              <input id="confirmPassword" name="confirmPassword" type={showConfirm ? "text" : "password"} placeholder="Re-type password" value={form.confirmPassword} onChange={onChange} required autoComplete="new-password" />
              <button type="button" className="eye-btn" onClick={() => setShowConfirm(!showConfirm)}>
                {showConfirm ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && <div className="field-error">{fieldErrors.confirmPassword}</div>}
          </div>
          
          <div className="form-group">
            <label htmlFor="profile_pic">Profile Picture</label>
            <input id="profile_pic" type="file" accept="image/*" onChange={e=>setFile(e.target.files[0])} />
          </div>
          
          <button type="submit" className="btn-primary" disabled={!isFormValid || isLoading}>Register</button>
        </form>
        <div className="divider-text">Already have an account?</div>
        <button onClick={()=>Router.push('/login')} className="btn-gray">Back to Login</button>
      </div>
      <ToastContainer toasts={toasts} onRemove={() => {}} />
    </div>
  )
}
