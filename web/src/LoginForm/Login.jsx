import React from 'react'
import InputField from './InputField'
import { supabase } from './supabaseClient'

export const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
   const { error } = await supabase.auth.signInWithPassword({ 
    email: formData.email, password: formData.password })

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
        <h1>Login</h1>

       {errorMsg && <p>{errorMsg}</p>}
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

        <button type="submit">Login</button>
      </form>
    </div>
  );
};

