

import {Link, Navigate, useLocation} from "react-router-dom";
import {useContext, useState} from "react";
import axios from "axios";
import {UserContext} from "../UserContext.jsx";
import "./AuthForms.css";

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [redirect, setRedirect] = useState(false);
  const {setUser} = useContext(UserContext);
  const location = useLocation();
  const role = location.state?.role || localStorage.getItem('role');
  async function handleLoginSubmit(ev) {
    ev.preventDefault();
    try {
      const {data} = await axios.post('/login', {email,password} );
      setUser(data);
      alert('Login successful');
      setRedirect(true);
    } catch (e) {
      alert('Login failed');
    }
  }

  if (redirect) {
    if(role==='vendor')
    {
      return <Navigate to={'/vendor'} />
    }
    else if(role==='farmer')
    {
      return <Navigate to={'/account'} />
    }
    return <Navigate to={role === 'delivery' ? '/delivery' : '/account'} />
  }

  return (
    <div className="mt-4 grow flex items-center justify-around">
      <div className="auth-panel mb-36">
        <h1 className="text-4xl text-center mb-4">Login</h1>
        {location.state?.registrationComplete && (
          <p className="text-center text-green-700" role="status">Registration successful. Please log in.</p>
        )}
        <form className="auth-form mt-3 mx-auto" onSubmit={handleLoginSubmit}>
          <input type="email"
                 className="auth-field"
                 placeholder="your@email.com"
                 value={email}
                 onChange={ev => setEmail(ev.target.value)} />
          <input type="password"
                 placeholder="password"
                 className="auth-field"
                 value={password}
                 onChange={ev => setPassword(ev.target.value)} />
          <button className="primary auth-submit" type="submit">Login</button>
          <div className="auth-form-footer text-gray-500">
            Don't have an account yet? <Link className="underline text-black" to={'/register'}>Register now</Link>
          </div>
        </form>
      </div>
    </div>
  );
}