import React, {useState} from 'react'
import InputField from '../components/InputField'
import { supabase } from '../database/supabaseClient'

export const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: ''
  });
  const [errorMsg, setErrorMsg] = useState('')
  const [signUp, setSignUp] = useState(false)
  const [info, setInfo] = useState('')
  const forgot = async () => {
    setErrorMsg(''); setInfo('')
    if (!formData.email) { setErrorMsg('Type your email above first, then tap Forgot password.'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(formData.email, { redirectTo: window.location.origin + window.location.pathname })
    if (error) setErrorMsg(error.message)
    else setInfo('If that email has an account, a reset link is on its way. Open it on this device.')
  }
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg(''); setInfo('')
   if (signUp) {
     const { data, error } = await supabase.auth.signUp({ email: formData.email, password: formData.password, options: { data: { full_name: (formData.first_name + ' ' + formData.last_name).trim() } } })
     if (error) setErrorMsg(error.message)
     else if (!data.session) setInfo('Account created. Check your email to confirm, then log in.')
     return
   }
   
   const { error } = await supabase.auth.signInWithPassword({email: formData.email, password: formData.password })

   if (error) {
      setErrorMsg(error.message);
      console.error('Login error:', error.message);
    } else {
      console.log('Logged in successfully!');
    }
  };

  return (
    <div className='wrapper'>
      <form onSubmit={handleSubmit}>
        <h1>{signUp ? 'Create account' : 'Login'}</h1>

       {errorMsg && <p>{errorMsg}</p>}
       {info && <p>{info}</p>}
        {signUp && (<>
          <InputField label="First name" name="first_name" type="text" value={formData.first_name} onChange={handleChange} placeholder="First name" required />
          <InputField label="Surname" name="last_name" type="text" value={formData.last_name} onChange={handleChange} placeholder="Surname" required />
        </>)}
        <InputField
          label="Email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="Enter your email"
          required
        />

        <InputField
          label="Password"
          name="password"
          type="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter your password"
          required
        />

        <button type="submit">{signUp ? 'Sign up' : 'Login'}</button>
        {!signUp && <p style={{ textAlign: 'center', fontSize: 13 }}><a href="#" onClick={(e) => { e.preventDefault(); forgot() }}>Forgot password?</a></p>}
        <p style={{ textAlign: 'center', fontSize: 13 }}>
          {signUp ? 'Already have an account? ' : 'New customer? '}
          <a href="#" onClick={(e) => { e.preventDefault(); setSignUp(!signUp); setErrorMsg(''); setInfo('') }}>
            {signUp ? 'Log in' : 'Create an account'}
          </a>
        </p>
      </form>
    </div>
  );
};

