import { useEffect, useState } from 'react';
import Router from 'next/router';
import { startGame } from '../api';
import { useToast, ToastContainer } from '../hooks/useToast';

export default function Home(){
  const [user,setUser]=useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toasts, showToast } = useToast();

  useEffect(()=>{
    const u = localStorage.getItem('user');
    if (!u) Router.push('/login'); else setUser(JSON.parse(u));
  },[]);

  function logout(){
    setIsLoading(true);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('currentGame');
    showToast('Logged out successfully', 'success');
    setTimeout(() => Router.push('/login'), 500);
  }

  async function handleStartGame(){
    setIsLoading(true);
    const token = localStorage.getItem('token');
    try {
      const { data } = await startGame(token);
      localStorage.setItem('currentGame', JSON.stringify({ gameId: data.gameId, questions: data.questions }));
      Router.push('/game');
    } catch (error) {
      showToast(error.response?.data?.error || 'Failed to start game', 'error');
      setIsLoading(false);
    }
  }

  if (!user) return null;
  return (
    <div className="home-container">
      <div className="home-menu-card">
        {/* Profile Header */}
        <div className="menu-profile-header">
          <div className="menu-profile-pic">
            {user.profile_pic ? (
              <img src={`http://localhost:4000${user.profile_pic}`} alt="profile" />
            ) : (
              <div className="menu-avatar-placeholder">{user.first_name?.charAt(0)}{user.last_name?.charAt(0)}</div>
            )}
          </div>
          <div className="menu-profile-info">
            <h3>{user.first_name} {user.last_name}</h3>
            <p className="profile-email">
                <strong>Email:</strong>
                     {user.email}</p>
            <p className="profile-detail"> <strong>DOB:</strong> {user.birthdate ? new Date(user.birthdate)?.toLocaleDateString() : 'N/A'}</p>
            <p className="profile-detail"> <strong>Phone:</strong>: {user.phone || 'N/A'}</p>
          </div>
        </div>

        <div className="menu-items">
          <button className="menu-item" onClick={handleStartGame} disabled={isLoading}>
            <span className="menu-icon">▶️</span>
            <div className="menu-item-text">
              <div className="menu-item-title">Start Game</div>
              <div className="menu-item-subtitle">Begin math challenge</div>
            </div>
          </button>
        </div>

        {/* Logout Button */}
        <button className="logout-button" onClick={logout} disabled={isLoading}>
          Logout <span className="logout-icon">↗️</span>
        </button>
      </div>
      <ToastContainer toasts={toasts} onRemove={() => {}} />
    </div>
  )
}
