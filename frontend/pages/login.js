import { useState } from 'react';
import Router from 'next/router';
import { loginUser } from '../api';
import { useToast, ToastContainer } from '../hooks/useToast';

function validateEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

export default function Login(){
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toasts, showToast } = useToast();

  function validateField(name, value) {
    const errors = { ...fieldErrors };
    switch(name) {
      case 'email':
        if (!value.trim()) errors.email = 'Email is required';
        else if (!validateEmail(value)) errors.email = 'Invalid email format';
        else delete errors.email;
        break;
      case 'password':
        if (!value) errors.password = 'Password is required';
        else delete errors.password;
        break;
      default:
        break;
    }
    setFieldErrors(errors);
    return errors;
  }

  function onEmailChange(e) {
    setEmail(e.target.value);
    validateField('email', e.target.value);
  }

  function onPasswordChange(e) {
    setPassword(e.target.value);
    validateField('password', e.target.value);
  }

  const isFormValid = email && password && validateEmail(email) && !Object.keys(fieldErrors).length;

  async function submit(e){
    e.preventDefault();
    setIsLoading(true);
    try {
      const { data } = await loginUser(email, password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showToast('Login successful!', 'success', 2000);
      setTimeout(() => Router.push('/home'), 2000);
    } catch (error) {
      showToast(error.response?.data?.error || 'Login failed', 'error');
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>User Login</h2>
        <form onSubmit={submit} autoComplete="off">
          <input type="text" name="fake-username" autoComplete="username" style={{position:'absolute', left:'-9999px', top:'-9999px'}} />
          <input type="password" name="fake-password" autoComplete="current-password" style={{position:'absolute', left:'-9999px', top:'-9999px'}} />
          <div className="form-group">
            <label htmlFor="email">Email Address <span style={{color:'#e74c3c'}}>*</span></label>
            <input id="email" value={email} onChange={onEmailChange} placeholder="Enter your email" type="email" required autoComplete="email" />
            {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
          </div>
          <div className="form-group">
            <label htmlFor="password">Password <span style={{color:'#e74c3c'}}>*</span></label>
            <div className="password-input-wrapper">
              <input id="password" value={password} autoComplete={false} onChange={onPasswordChange} type={showPassword ? "text" : "password"} placeholder="Enter your password" required autoComplete="current-password" />
              <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                )}
              </button>
            </div>
            {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
          </div>
          <button type="submit" className="btn-primary" disabled={!isFormValid || isLoading}>Login</button>
        </form>
        <div className="divider-text">Don't have an account?</div>
        <button onClick={()=>Router.push('/register')} className="btn-secondary">Create Account</button>
      </div>
      <ToastContainer toasts={toasts} onRemove={() => {}} />
    </div>
  )
}
