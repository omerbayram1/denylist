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
  const [shipTypes, setShipTypes] = useState({});
  const [enemies, setEnemies] = useState([]);

  useEffect(() => {
    checkAuth();
    fetchShipTypes();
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

  const fetchShipTypes = async () => {
    try {
      const response = await axios.get(`${API}/ships/types`);
      setShipTypes(response.data);
    } catch (error) {
      console.error('Failed to fetch ship types:', error);
    }
  };

  // Auth functions
  const register = async (email, password, name) => {
    try {
      const response = await axios.post(`${API}/auth/register`, 
        { email, password, name },
        { withCredentials: true }
      );
      setUser(response.data.user);
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Registration failed';
    }
  };

  const loginWithEmail = async (email, password) => {
    try {
      const response = await axios.post(`${API}/auth/login`, 
        { email, password },
        { withCredentials: true }
      );
      setUser(response.data.user);
      setLanguage(response.data.user.language || 'tr');
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Login failed';
    }
  };

  const loginWithGoogle = async (sessionId) => {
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

  const instantRepair = async () => {
    try {
      const response = await axios.post(`${API}/ship/speed-repair`, {}, { withCredentials: true });
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Instant repair failed';
    }
  };

  const buyShip = async (shipType, currency = 'gold') => {
    try {
      const response = await axios.post(`${API}/ship/buy`,
        { ship_type: shipType, currency },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Purchase failed';
    }
  };

  const selectShip = async (shipType) => {
    try {
      const response = await axios.post(`${API}/ship/select`,
        { ship_type: shipType },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Selection failed';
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
  const fetchEnemies = async () => {
    try {
      const response = await axios.get(`${API}/battle/enemies`, { withCredentials: true });
      setEnemies(response.data);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch enemies:', error);
      return [];
    }
  };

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

  const movePlayer = async (x, y, rotation = null) => {
    try {
      const response = await axios.post(`${API}/player/move`,
        { x, y, rotation },
        { withCredentials: true }
      );
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Move failed';
    }
  };

  const stopSailing = async () => {
    try {
      await axios.post(`${API}/player/stop-sailing`, {}, { withCredentials: true });
      await fetchPlayer();
    } catch (error) {
      console.error('Failed to stop sailing:', error);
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

  // Shop actions
  const buyGoldWithDiamonds = async (amount) => {
    try {
      const response = await axios.post(`${API}/shop/buy-gold?amount=${amount}`, {}, { withCredentials: true });
      await fetchPlayer();
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Purchase failed';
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

  // Admin functions
  const getAdminStats = async () => {
    try {
      const response = await axios.get(`${API}/admin/stats`, { withCredentials: true });
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Failed to fetch admin stats';
    }
  };

  const getAllPlayers = async (skip = 0, limit = 50) => {
    try {
      const response = await axios.get(`${API}/admin/players?skip=${skip}&limit=${limit}`, { withCredentials: true });
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Failed to fetch players';
    }
  };

  const adminGift = async (playerId, gold = 0, diamonds = 0, shipType = null) => {
    try {
      const response = await axios.post(`${API}/admin/gift`, 
        { player_id: playerId, gold, diamonds, ship_type: shipType },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Gift failed';
    }
  };

  const adminBan = async (playerId, reason) => {
    try {
      const response = await axios.post(`${API}/admin/ban`, 
        { player_id: playerId, reason },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Ban failed';
    }
  };

  const adminUnban = async (playerId) => {
    try {
      const response = await axios.post(`${API}/admin/unban/${playerId}`, {}, { withCredentials: true });
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || 'Unban failed';
    }
  };

  const value = {
    user,
    player,
    language,
    loading,
    locations,
    leaderboard,
    shipTypes,
    enemies,
    setUser,
    setPlayer,
    register,
    loginWithEmail,
    loginWithGoogle,
    logout,
    checkAuth,
    fetchPlayer,
    updateLanguage,
    upgradeShip,
    repairShip,
    instantRepair,
    buyShip,
    selectShip,
    hireCrew,
    fireCrew,
    fetchEnemies,
    battleNPC,
    battlePvP,
    fetchLocations,
    movePlayer,
    stopSailing,
    trade,
    buyGoldWithDiamonds,
    fetchLeaderboard,
    fetchPvPTargets,
    joinAlliance,
    getAdminStats,
    getAllPlayers,
    adminGift,
    adminBan,
    adminUnban
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
};
