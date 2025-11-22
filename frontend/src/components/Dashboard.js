import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, 
  MessageSquare, 
  BarChart3, 
  Gift, 
  LogOut, 
  Send,
  Loader,
  AlertCircle,
  CheckCircle,
  Calendar,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Search,
  X
} from 'lucide-react';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const Dashboard = ({ token, onLogout }) => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [usersPerPage] = useState(10);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  
  // Broadcast state
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  const axiosConfig = {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (page = 1, resetSearch = false) => {
    try {
      setLoading(true);
      const [statsResponse, usersResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/stats`, axiosConfig),
        axios.get(`${API_BASE_URL}/api/users?page=1&limit=1000`, axiosConfig) // Get all users for search
      ]);

      setStats(statsResponse.data);
      setAllUsers(usersResponse.data.users);
      
      if (resetSearch) {
        setSearchTerm('');
        setFilteredUsers(usersResponse.data.users);
      } else if (!searchTerm) {
        setFilteredUsers(usersResponse.data.users);
      }
      
      setError('');
    } catch (error) {
      console.error('Error fetching data:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        onLogout();
      } else {
        setError('Error cargando datos. Intenta refrescar la página.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    
    if (!broadcastMessage.trim()) {
      alert('Por favor, escribe un mensaje');
      return;
    }

    if (broadcastMessage.length > 4096) {
      alert('El mensaje es muy largo (máximo 4096 caracteres)');
      return;
    }

    const confirmed = window.confirm(
      `¿Estás seguro de enviar este mensaje a ${stats?.totalUsers || 0} usuarios?`
    );

    if (!confirmed) return;

    setBroadcasting(true);
    setBroadcastSuccess(false);

    try {
      await axios.post(`${API_BASE_URL}/api/broadcast`, {
        message: broadcastMessage
      }, axiosConfig);

      setBroadcastSuccess(true);
      setBroadcastMessage('');
      
      // Auto-hide success message after 5 seconds
      setTimeout(() => setBroadcastSuccess(false), 5000);
      
    } catch (error) {
      console.error('Broadcast error:', error);
      alert('Error enviando mensaje. Intenta nuevamente.');
    } finally {
      setBroadcasting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Search functions
  const handleSearch = (term) => {
    setSearchTerm(term);
    setCurrentPage(1);
    
    if (!term.trim()) {
      setFilteredUsers(allUsers);
    } else {
      const filtered = allUsers.filter(user => {
        const searchLower = term.toLowerCase();
        return (
          user.id.toString().includes(searchLower) ||
          user.telegram_id.toLowerCase().includes(searchLower) ||
          (user.username && user.username.toLowerCase().includes(searchLower)) ||
          (user.first_name && user.first_name.toLowerCase().includes(searchLower)) ||
          (user.last_name && user.last_name.toLowerCase().includes(searchLower)) ||
          `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchLower)
        );
      });
      setFilteredUsers(filtered);
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setFilteredUsers(allUsers);
    setCurrentPage(1);
  };

  // Get paginated users from filtered results
  const getPaginatedUsers = () => {
    const startIndex = (currentPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    return filteredUsers.slice(startIndex, endIndex);
  };

  // Update pagination calculations
  const paginatedUsers = getPaginatedUsers();
  const totalFilteredUsers = filteredUsers.length;
  const calculatedTotalPages = Math.ceil(totalFilteredUsers / usersPerPage);

  // Pagination functions
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= calculatedTotalPages) {
      setCurrentPage(newPage);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < calculatedTotalPages) {
      handlePageChange(currentPage + 1);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <Loader className="loading-spinner" size={32} />
        <p>Cargando panel administrativo...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-title">
            <h1>Panel Administrativo</h1>
           {/* <p>Sistema de Marketing Attribution</p>}*/}
          </div>
          <button onClick={onLogout} className="logout-button">
            <LogOut size={20} />
            Cerrar Sesión
          </button>
        </div>
      </header>

      {/* Navigation */}
      <nav className="dashboard-nav">
        <button
          className={`nav-button ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <BarChart3 size={20} />
          Resumen
        </button>
        <button
          className={`nav-button ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={20} />
          Usuarios
        </button>
        <button
          className={`nav-button ${activeTab === 'broadcast' ? 'active' : ''}`}
          onClick={() => setActiveTab('broadcast')}
        >
          <MessageSquare size={20} />
          Difusión
        </button>
      </nav>

      {/* Main Content */}
      <main className="dashboard-main">
        {error && (
          <div className="error-banner">
            <AlertCircle size={20} />
            {error}
            <button onClick={fetchData}>Reintentar</button>
          </div>
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && stats && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">
                  <Users size={24} />
                </div>
                <div className="stat-content">
                  <h3>Total Usuarios</h3>
                  <p className="stat-number">{stats.totalUsers}</p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <Calendar size={24} />
                </div>
                <div className="stat-content">
                  <h3>Nuevos Hoy</h3>
                  <p className="stat-number">{stats.newUsersToday}</p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <TrendingUp size={24} />
                </div>
                <div className="stat-content">
                  <h3>Esta Semana</h3>
                  <p className="stat-number">{stats.newUsersThisWeek}</p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <Gift size={24} />
                </div>
                <div className="stat-content">
                  <h3>Códigos Generados</h3>
                  <p className="stat-number">{stats.total_codes}</p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <CheckCircle size={24} />
                </div>
                <div className="stat-content">
                  <h3>Códigos Usados</h3>
                  <p className="stat-number">{stats.used_codes}</p>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <BarChart3 size={24} />
                </div>
                <div className="stat-content">
                  <h3>Tasa de Uso</h3>
                  <p className="stat-number">{stats.usage_rate}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="users-tab">
            <div className="tab-header">
              <h2>Usuarios</h2>
              <div className="header-actions">
                <div className="pagination-info">
                  <span>
                    Mostrando {paginatedUsers.length > 0 ? ((currentPage - 1) * usersPerPage + 1) : 0} - {Math.min(currentPage * usersPerPage, totalFilteredUsers)} de {totalFilteredUsers} usuarios
                    {searchTerm && ` (filtrados de ${allUsers.length})`}
                  </span>
                </div>
                <button onClick={() => fetchData(1, true)} className="refresh-button">
                  Actualizar
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <div className="search-container">
              <div className="search-input-wrapper">
                <Search className="search-icon" size={20} />
                <input
                  type="text"
                  placeholder="Buscar por ID, nombre, usuario o Telegram ID..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="search-input"
                />
                {searchTerm && (
                  <button onClick={clearSearch} className="clear-search-button">
                    <X size={16} />
                  </button>
                )}
              </div>
              {searchTerm && (
                <div className="search-results-info">
                  {totalFilteredUsers === 0 ? (
                    <span className="no-results">No se encontraron usuarios</span>
                  ) : (
                    <span className="results-count">
                      {totalFilteredUsers} usuario{totalFilteredUsers !== 1 ? 's' : ''} encontrado{totalFilteredUsers !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="users-table-container">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Usuario</th>
                    <th>Telegram ID</th>
                    <th>Fecha Registro</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.map(user => (
                    <tr key={user.id}>
                      <td>{user.id}</td>
                      <td>{user.first_name} {user.last_name}</td>
                      <td>@{user.username || 'N/A'}</td>
                      <td>{user.telegram_id}</td>
                      <td>{formatDate(user.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {paginatedUsers.length === 0 && !searchTerm && (
                <div className="empty-state">
                  <Users size={48} />
                  <p>No hay usuarios registrados aún</p>
                </div>
              )}

              {paginatedUsers.length === 0 && searchTerm && (
                <div className="empty-state">
                  <Search size={48} />
                  <p>No se encontraron usuarios que coincidan con "{searchTerm}"</p>
                  <button onClick={clearSearch} className="clear-search-link">
                    Limpiar búsqueda
                  </button>
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            {calculatedTotalPages > 1 && (
              <div className="pagination-container">
                <div className="pagination-controls">
                  <button 
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                    className="pagination-button"
                  >
                    <ChevronLeft size={20} />
                    Anterior
                  </button>
                  
                  <div className="pagination-pages">
                    {Array.from({ length: Math.min(5, calculatedTotalPages) }, (_, i) => {
                      let pageNum;
                      if (calculatedTotalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= calculatedTotalPages - 2) {
                        pageNum = calculatedTotalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`pagination-page ${currentPage === pageNum ? 'active' : ''}`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  
                  <button 
                    onClick={handleNextPage}
                    disabled={currentPage === calculatedTotalPages}
                    className="pagination-button"
                  >
                    Siguiente
                    <ChevronRight size={20} />
                  </button>
                </div>
                
                <div className="pagination-summary">
                  Página {currentPage} de {calculatedTotalPages}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Broadcast Tab */}
        {activeTab === 'broadcast' && (
          <div className="broadcast-tab">
            <div className="tab-header">
              <h2>Difusión Masiva</h2>
            </div>

            {broadcastSuccess && (
              <div className="success-banner">
                <CheckCircle size={20} />
                Mensaje enviado exitosamente.
              </div>
            )}

            <form onSubmit={handleBroadcast} className="broadcast-form">
              <div className="form-group">
                <label htmlFor="message">Mensaje</label>
                <textarea
                  id="message"
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Escribe un mensaje"
                  rows={8}
                  disabled={broadcasting}
                />
                <div className="character-count">
                  {broadcastMessage.length}/4096 caracteres
                </div>
              </div>

              <div className="broadcast-info">
                <p>
                  📊 Este mensaje será enviado a <strong>{stats?.totalUsers || 0}</strong> usuarios
                </p>
                <p>
                  ⏱️ Estimado de envío: ~{Math.ceil((stats?.totalUsers || 0) * 0.5 / 60)} minutos
                </p>
              </div>

              <button
                type="submit"
                className="broadcast-button"
                disabled={broadcasting || !broadcastMessage.trim()}
              >
                {broadcasting ? (
                  <>
                    <Loader className="button-spinner" size={20} />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send size={20} />
                    Enviar Mensaje
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
