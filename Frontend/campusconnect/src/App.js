import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [showLogin, setShowLogin] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  useEffect(() => {
    axios.get(`${API_URL}/events`).then(res => setEvents(res.data)).catch(() => {});
  }, []);

  const handleLogin = async () => {
    try {
      const res = await axios.post(`${API_URL}/login`, {
        email: formData.email,
        password: formData.password
      });
      localStorage.setItem('token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      setShowLogin(false);
    } catch (error) {
      alert(error.response?.data?.error || 'Login failed');
    }
  };

  const handleRegister = async () => {
    try {
      await axios.post(`${API_URL}/register`, formData);
      alert('Registered! Please login.');
    } catch (error) {
      alert(error.response?.data?.error || 'Registration failed');
    }
  };

  const createEvent = async () => {
    const title = prompt('Event Title:');
    const description = prompt('Description:');
    const event_date = prompt('Date (2025-12-15 10:00):');
    
    try {
      await axios.post(`${API_URL}/events`, 
        { title, description, event_date },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const res = await axios.get(`${API_URL}/events`);
      setEvents(res.data);
      alert('Event created!');
    } catch (error) {
      alert('Error creating event');
    }
  };

  const registerEvent = async (eventId) => {
    try {
      await axios.post(`${API_URL}/events/${eventId}/register`, {}, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('✅ Registered successfully!');
    } catch (error) {
      alert(error.response?.data?.error || 'Registration failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
  };

  return (
    <div className="App">
      <header>
        <h1>🎓 CampusConnect</h1>
        {user ? (
          <div>
            <span>Hi, {user.name}! </span>
            <button onClick={createEvent}>➕ Create Event</button>
            <button onClick={logout}>🚪 Logout</button>
          </div>
        ) : (
          <button onClick={() => setShowLogin(!showLogin)}>
            {showLogin ? '❌ Close' : '🔐 Login/Register'}
          </button>
        )}
      </header>

      {showLogin && (
        <div className="login-form">
          <h3>Login / Register</h3>
          <input 
            placeholder="Full Name" 
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
          />
          <input 
            placeholder="Email" 
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
          />
          <input 
            type="password"
            placeholder="Password" 
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
          />
          <button onClick={handleRegister}>📝 Register</button>
          <button onClick={handleLogin}>🔑 Login</button>
        </div>
      )}

      <div className="events">
        <h2>📅 Upcoming Events</h2>
        {events.length === 0 ? (
          <p>No events yet. Create one after login!</p>
        ) : (
          events.map(event => (
            <div key={event.id} className="event-card">
              <h3>{event.title}</h3>
              <p>{event.description}</p>
              <p><strong>Date:</strong> {new Date(event.event_date).toLocaleString()}</p>
              {user && (
                <button onClick={() => registerEvent(event.id)}>
                  📝 Register
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default App;
