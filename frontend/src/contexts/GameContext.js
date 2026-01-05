import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const GameContext = createContext(null);

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

export const GameProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [player, setPlayer] = useState(null);
  const [language, setLanguage] = useState('tr');
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  // Check auth on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`, {
        withCredentials: true
      });
      setUser(response.data);
      setLanguage(response.data.language || 'tr');
      await fetchPlayer();
    } catch (error) {
      console.log('Not authenticated');
      setUser(null);
      setPlayer(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlayer = async () => {
    try {
      const response = await axios.get(`${API}/player`, {
        withCredentials: true
      });
      setPlayer(response.data);
    } catch (error) {
      console.error('Failed to fetch player:', error);
    }
  };

  const login = async (sessionId) => {
    try {
      const response = await axios.post(`${API}/auth/session`, 
        { session_id: sessionId },
        { withCredentials: true }
      );
      setUser(response.data.user);
      setLanguage(response.data.user.language || 'tr');
      await fetchPlayer();
      return response.data;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await axios.post(`${API}/auth/logout`, {}, { withCredentials: true });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setPlayer(null);
    }
  };

  const updateLanguage = async (lang) => {
    try {
      await axios.put(`${API}/auth/language`, 
        { language: lang },
        { withCredentials: true }
      );
      setLanguage(lang);
    } catch (error) {
      console.error('Failed to update language:', error);
    }
  };

  // Ship actions
  const upgradeShip = async (upgradeType) => {
    try {
      const response = await axios.post(`${API}/ship/upgrade`,
        { upgrade_type: upgradeType },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Upgrade failed';
    }
  };

  const repairShip = async () => {
    try {
      const response = await axios.post(`${API}/ship/repair`, {}, { withCredentials: true });
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Repair failed';
    }
  };

  // Crew actions
  const hireCrew = async (role, name) => {
    try {
      const response = await axios.post(`${API}/crew/hire`,
        { role, name },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Hire failed';
    }
  };

  const fireCrew = async (crewId) => {
    try {
      const response = await axios.delete(`${API}/crew/${crewId}`, { withCredentials: true });
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Fire failed';
    }
  };

  // Battle actions
  const battleNPC = async () => {
    try {
      const response = await axios.post(`${API}/battle/npc`, {}, { withCredentials: true });
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Battle failed';
    }
  };

  const battlePvP = async (targetId) => {
    try {
      const response = await axios.post(`${API}/battle/pvp`,
        { target_id: targetId },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Battle failed';
    }
  };

  // Map actions
  const fetchLocations = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/map/locations`);
      setLocations(response.data);
    } catch (error) {
      console.error('Failed to fetch locations:', error);
    }
  }, []);

  const movePlayer = async (x, y) => {
    try {
      const response = await axios.post(`${API}/player/move`,
        { x, y },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Move failed';
    }
  };

  // Market actions
  const trade = async (item, quantity, action) => {
    try {
      const response = await axios.post(`${API}/market/trade`,
        { item, quantity, action },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Trade failed';
    }
  };

  // Leaderboard
  const fetchLeaderboard = useCallback(async (sortBy = 'reputation') => {
    try {
      const response = await axios.get(`${API}/leaderboard?sort_by=${sortBy}`);
      setLeaderboard(response.data);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    }
  }, []);

  // PvP targets
  const fetchPvPTargets = async () => {
    try {
      const response = await axios.get(`${API}/leaderboard/pvp-targets`, { withCredentials: true });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch PvP targets:', error);
      return [];
    }
  };

  // Alliance
  const joinAlliance = async (alliance) => {
    try {
      const response = await axios.post(`${API}/alliance/join/${alliance}`, {}, { withCredentials: true });
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Join alliance failed';
    }
  };

  const value = {
    user,
    player,
    language,
    loading,
    locations,
    leaderboard,
    setUser,
    setPlayer,
    login,
    logout,
    checkAuth,
    fetchPlayer,
    updateLanguage,
    upgradeShip,
    repairShip,
    hireCrew,
    fireCrew,
    battleNPC,
    battlePvP,
    fetchLocations,
    movePlayer,
    trade,
    fetchLeaderboard,
    fetchPvPTargets,
    joinAlliance
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
};
