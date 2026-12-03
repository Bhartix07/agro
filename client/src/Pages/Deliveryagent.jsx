import {useEffect, useState} from 'react';
import axios from 'axios';
import PlaceImg from '../Components/PlaceImg';
import {Link} from 'react-router-dom';
import BookingDates from '../Components/BookingDates';

export default function Deliveryagent() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requiresLogin, setRequiresLogin] = useState(false);

  useEffect(() => {
    let active = true;
    axios.get('/bookings')
      .then(({data}) => {
        if (active) setBookings(Array.isArray(data) ? data : []);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.response?.status === 401) {
          setRequiresLogin(true);
          setError('Please log in to view delivery orders.');
          return;
        }
        console.error('Failed to load delivery orders:', requestError.message);
        setError('Delivery orders could not be loaded. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="container mx-auto px-4">
      <h1 className="text-3xl font-bold mt-12 mb-8">Orders Received</h1>
      {loading && <p role="status">Loading delivery orders…</p>}
      {!loading && error && (
        <div className="rounded-xl bg-gray-50 p-6 text-center" role="alert">
          <p>{error}</p>
          {requiresLogin && (
            <Link
              className="mt-4 inline-flex rounded-full bg-green-700 px-5 py-3 font-semibold text-white"
              to="/login"
              state={{role: 'delivery'}}
              onClick={() => localStorage.setItem('role', 'delivery')}
            >
              Login as a delivery agent
            </Link>
          )}
        </div>
      )}
      {!loading && !error && bookings.length === 0 && (
        <p className="rounded-xl bg-gray-50 p-6 text-center text-gray-600">
          No delivery orders are available yet.
        </p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {!loading && !error && bookings.map((booking) => (
          <article key={booking._id} className="overflow-hidden rounded-xl bg-white shadow-md transition duration-300 ease-in-out hover:shadow-lg">
            <Link to={`/account/bookings/${booking._id}`} className="block">
              <div className="flex h-48 items-center justify-center overflow-hidden rounded-t-xl bg-gray-100">
                {booking.place && <PlaceImg place={booking.place} className="h-full w-full object-cover" />}
              </div>
              <div className="p-4">
                <h2 className="mb-2 text-xl font-semibold">{booking.place?.title || 'Produce order'}</h2>
                <BookingDates booking={booking} className="mb-4 text-gray-500" />
                <span className="text-lg font-semibold text-gray-800">Total price: ₹{booking.price}</span>
              </div>
            </Link>
            <div className="flex justify-end gap-3 p-4 pt-0">
              <Link to={`/account/bookings/${booking._id}`} className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700">Accept order</Link>
              <Link to="/delivery" className="rounded-md bg-red-500 px-4 py-2 text-white hover:bg-red-600">Reject order</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
