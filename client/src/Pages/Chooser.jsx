import {Link} from 'react-router-dom';
import farmer from '../assets/farmer.svg';
import delivery from '../assets/del.svg';
import vendor from '../assets/vendor.png';
import './Chooser.css';

const roles = [
  {
    id: 'farmer',
    title: "I'm a Farmer",
    description: 'Find buyers and bring your harvest to the marketplace.',
    image: farmer,
  },
  {
    id: 'delivery',
    title: "I'm a Delivery Agent",
    description: 'Sign in to view and manage your delivery assignments.',
    image: delivery,
  },
  {
    id: 'vendor',
    title: "I'm a Vendor",
    description: 'Find fresh produce and connect with farmers.',
    image: vendor,
  },
];

export default function Chooser() {
  return (
    <main className="role-picker">
      <h1>Choose your Login Role</h1>
      <div className="role-picker-grid">
        {roles.map((role) => (
          <article className="role-card" key={role.id}>
            <img className="role-card-image" src={role.image} alt="" />
            <h2>{role.title}</h2>
            <p>{role.description}</p>
            <Link
              className="role-login-button"
              to="/login"
              state={{role: role.id}}
              onClick={() => localStorage.setItem('role', role.id)}
            >
              Login
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
