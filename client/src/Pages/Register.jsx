import {Link, useNavigate} from "react-router-dom";
import {useState} from "react";
import axios from "axios";
import FarmingAssistant from "../Components/FarmingAssistant.jsx";
import "./AuthForms.css";

export default function Register() {
  const navigate = useNavigate();
  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');

  async function registerUser(ev) {
    ev.preventDefault();
    setError('');
    try {
      await axios.post('/register', {name, email, password});
      navigate('/login', {state: {registrationComplete: true}});
    } catch (e) {
      setError(e.response?.data?.error || 'Registration failed. Please try again.');
    }
  }
  return (
    <>
      <div className="mt-4 grow flex items-center justify-around">
        <div className="auth-panel mb-36">
          <h1 className="text-4xl text-center mb-4">Register</h1>
          <form className="auth-form mx-auto" onSubmit={registerUser}>
            <input type="text"
                   className="auth-field"
                   required
                   placeholder="John Doe"
                   value={name}
                   onChange={ev => setName(ev.target.value)} />
            <input type="email"
                   className="auth-field"
                   required
                   placeholder="your@email.com"
                   value={email}
                   onChange={ev => setEmail(ev.target.value)} />
            <input type="password"
                   className="auth-field"
                   required
                   placeholder="password"
                   value={password}
                   onChange={ev => setPassword(ev.target.value)} />
            <button className="primary auth-submit" type="submit">Register</button>
            {error && <p className="mt-3 text-center text-red-600" role="alert">{error}</p>}
            <div className="auth-form-footer text-gray-500">
              Already a member? <Link className="underline text-black" to={'/login'}>Login</Link>
            </div>
          </form>
        </div>
      </div>
      <FarmingAssistant />
    </>
  );
}