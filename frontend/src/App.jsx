import React, { useState, useEffect } from 'react';
import './App.css';

// --- CONSTANTES & UTILIDADES ---

// Iconos del sistema
const Icons = {
  TikTok: () => <span className="icon">🎵</span>,
  Instagram: () => <span className="icon">📸</span>,
  Twitter: () => <span className="icon">🐦</span>,
  Trending: () => <span className="icon">🔥</span>,
  Views: () => <span className="icon">👁️</span>,
  Likes: () => <span className="icon">❤️</span>,
  Info: () => <span className="info-icon">ℹ️</span>,
  All: () => <span className="icon">🌍</span>,
  Close: () => <span className="icon">✕</span>
};

// Paleta de colores para Categorías (Temas)
const topicColors = {
  'Tecnología': '#3b82f6',      // Azul
  'Lifestyle': '#10b981',       // Verde Esmeralda
  'Entretenimiento': '#f59e0b', // Ámbar
  'Noticias': '#ef4444',        // Rojo
  'General': '#8b5cf6'          // Violeta
};

// Maneja el icono 'i' y el texto emergente al hacer hover.
const InfoTooltip = ({ content }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="info-tooltip-container"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      tabIndex={0} /* permite foco con tab */
      aria-describedby="info-tooltip"
      role="button"
      style={{ display: 'inline-flex', alignItems: 'center' }}
    >
      <span className="info-icon" aria-hidden>ℹ️</span>
      {visible && (
        <div id="info-tooltip" className="info-tooltip" role="tooltip">
          {content}
        </div>
      )}
    </div>
  );
  
function App() {
  // --- ESTADOS DE LA APLICACIÓN ---
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Estado de Navegación (Filtro)
  const [activeFilter, setActiveFilter] = useState('General');
  
  // Estado de Interacción (Modal de Detalle)
  const [selectedPost, setSelectedPost] = useState(null);

  // --- EFECTOS (Data Fetching) ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('http://127.0.0.1:5000/api/dashboard-data');
        if (!response.ok) throw new Error('Error de comunicación con el servidor.');
        const jsonData = await response.json();
        setData(jsonData);
        setLoading(false);
      } catch (err) {
        console.error("Error crítico:", err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // --- PROCESAMIENTO DE DATOS (La Lógica Senior) ---
  const getProcessedView = () => {
    if (!data) return null;

    // 1. Filtrado del Feed
    // Si es 'General' mostramos todo, si no, filtramos por la red activa
    const feed = activeFilter === 'General' 
      ? data.feed 
      : data.feed.filter(post => post.network === activeFilter);

    // 2. Lógica de Gráficos Dinámicos (Ejes y Datos)
    let chartData = [];
    let chartTitle = "";
    let maxMetric = 0;

    if (activeFilter === 'General') {
      // VISTA GLOBAL -> Comparamos REDES
      chartData = data.charts.by_network;
      chartTitle = "Cuota de Mercado por Red Social";
    } else {
      // VISTA DETALLADA -> Comparamos CATEGORÍAS (Drill-down)
      // Usamos el 'breakdown' que envía el backend, filtramos por la red actual y ordenamos
      if (data.charts.breakdown) {
        chartData = data.charts.breakdown
          .filter(item => item.network === activeFilter)
          .sort((a, b) => b.views - a.views);
      }
      chartTitle = `Top Categorías en ${activeFilter}`;
    }

    // Calculamos el máximo para escalar las barras porcentualmente
    if (chartData.length > 0) {
      maxMetric = Math.max(...chartData.map(item => item.views));
    }

    // 3. KPIs Contextuales
    // Si filtramos, recalculamos el total de vistas basado en los datos visibles
    const totalViews = activeFilter === 'General'
      ? data.overview.total_views
      : chartData.reduce((acc, curr) => acc + curr.views, 0); // Suma de las categorías

    return {
      kpi: {
        views: totalViews,
        engagement: data.overview.avg_engagement,
        trend: data.overview.top_hashtag
      },
      charts: {
        data: chartData,
        title: chartTitle,
        max: maxMetric
      },
      feed: feed
    };
  };

  // Ejecutamos la lógica
  const view = getProcessedView();

  // --- RENDERIZADO DE PANTALLAS DE ESTADO ---
  if (loading) return <div className="full-screen-msg"><div className="spinner"></div><p>Cargando motor de análisis...</p></div>;
  if (error) return (
    <div className="full-screen-msg">
      <span style={{fontSize: "3rem"}}>⚠️</span>
      <h3>Error de Sistema</h3>
      <p>{error}</p>
      <button onClick={() => window.location.reload()} className="glass retry-btn">Reiniciar Sistema</button>
    </div>
  );

    // --- DEFINICIONES DE TOOLTIP ---
  const tooltipContent = {
    views: activeFilter === 'General' 
      ? 'Suma de todas las visualizaciones obtenidas de TikTok, Instagram y Twitter en los últimos 30 días.'
      : `Suma total de vistas para el filtro de ${activeFilter}. Solo incluye las categorías visibles.`,
    trend: 'El hashtag o tema con el mayor crecimiento y volumen de interacciones en el período analizado.',
    engagement: 'Tasa promedio de interacción (Likes + Comentarios) dividido por las Vistas, expresado en porcentaje.'
  };
  
  // --- RENDERIZADO PRINCIPAL ---
  return (
    <div className="dashboard-container">
      
      {/* 1. BARRA LATERAL DE NAVEGACIÓN */}
      <aside className="sidebar">
        <div className="logo-area">
          <img src="logo1.png" alt="Bear Media Logo" className="app-logo" />

        </div>
        
        <nav>
          <p className="nav-label">ANÁLISIS DE MERCADO</p>
          
          <a href="#" className={activeFilter === 'General' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveFilter('General'); }}>
            <div className="nav-item"><Icons.All /> Global</div>
          </a>
          
          <p className="nav-label">PLATAFORMAS</p>

          <a href="#" className={activeFilter === 'TikTok' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveFilter('TikTok'); }}>
            <div className="nav-item"><Icons.TikTok /> TikTok</div>
          </a>
          
          <a href="#" className={activeFilter === 'Instagram' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveFilter('Instagram'); }}>
            <div className="nav-item"><Icons.Instagram /> Instagram</div>
          </a>
          
          <a href="#" className={activeFilter === 'Twitter' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setActiveFilter('Twitter'); }}>
            <div className="nav-item"><Icons.Twitter /> Twitter / X</div>
          </a>
        </nav>
      </aside>

      {/* 2. ÁREA DE CONTENIDO */}
      <main className="main-content">
        <header className="top-bar">
          <div>
            <h2>{activeFilter === 'General' ? 'Visión Global' : `Análisis de ${activeFilter}`}</h2>
            <p className="subtitle">Inteligencia de datos en tiempo real</p>
          </div>
          <div className="date-badge">📅 Últimos 30 días</div>
        </header>

        {/* TARJETAS KPI */}
        <section className="kpi-grid">
          <div className="kpi-card glass">
            <div className="kpi-header"><Icons.Views /><span>ALCANCE TOTAL</span><InfoTooltip content={tooltipContent.views} /> {/* nuevo tooltip*/}</div>
            <h3>{view.kpi.views.toLocaleString()}</h3>
          </div>
          
          <div className="kpi-card glass highlight">
            <div className="kpi-header"><Icons.Trending /><span>TENDENCIA VIRAL</span><InfoTooltip content={tooltipContent.trend} /> {/* nuevo tooltip*/}</div>
            <h3 className="kpi-value-text">{view.kpi.trend}</h3>
          </div>

           <div className="kpi-card glass">
            <div className="kpi-header"><Icons.Likes /><span>ENGAGEMENT</span><InfoTooltip content={tooltipContent.engagement} /> {/* nuevo tooltip*/}</div>
            <h3>{view.kpi.engagement}%</h3>
          </div>
        </section>

        <div className="content-split">
          
          {/* GRÁFICOS INTELIGENTES */}
          <section className="charts-section glass">
             <div className="section-title">
               <h3>📊 {view.charts.title}</h3>
             </div>
             
             <div className="bars-container">
               {view.charts.data.length > 0 ? (
                 view.charts.data.map((item, idx) => {
                   // Determinamos qué estamos graficando: ¿Red o Tema?
                   const isGeneral = activeFilter === 'General';
                   const label = isGeneral ? item.network : item.topic;
                   
                   // Color dinámico: Clase CSS para redes, Color Hex para temas
                   const colorStyle = isGeneral ? {} : {
                     background: topicColors[item.topic] || '#cbd5e1',
                     boxShadow: `0 0 10px ${topicColors[item.topic]}66`
                   };
                   
                   // Clase base para la barra
                   const barClassName = isGeneral ? `bar-fill ${item.network.toLowerCase()}` : 'bar-fill';

                   return (
                     <div key={idx} className="bar-group">
                       <div className="bar-info">
                         <div className="network-label">
                            {/* Punto indicador */}
                           <span 
                             className={`network-dot ${isGeneral ? item.network.toLowerCase() : ''}`}
                             style={!isGeneral ? {background: topicColors[item.topic]} : {}}
                           ></span>
                           {label}
                         </div>
                         <span className="bar-value">{item.views.toLocaleString()}</span>
                       </div>
                       
                       <div className="bar-bg">
                         <div 
                           className={barClassName}
                           style={{ 
                             width: `${(item.views / view.charts.max) * 100}%`,
                             ...colorStyle
                           }}
                         ></div>
                       </div>
                     </div>
                   );
                 })
               ) : (
                 <div className="empty-state">No hay datos suficientes para esta vista.</div>
               )}
             </div>
          </section>

          {/* FEED INTERACTIVO */}
          <section className="feed-section glass">
            <div className="section-title">
              <h3>Publicaciones Recientes</h3>
            </div>
            
            <div className="feed-list">
              {view.feed.map((post, index) => (
                <div 
                  key={index} 
                  className="feed-item clickable"
                  onClick={() => setSelectedPost(post)} // <--- AQUÍ ESTÁ LA MAGIA DEL CLICK
                >
                  <div className={`network-icon-wrapper ${post.network.toLowerCase()}`}>
                    {post.network === 'TikTok' && <Icons.TikTok />}
                    {post.network === 'Instagram' && <Icons.Instagram />}
                    {post.network === 'Twitter' && <Icons.Twitter />}
                  </div>
                  
                  <div className="feed-content">
                    <div className="feed-meta">
                      <span className="topic-tag" style={{color: topicColors[post.topic]}}>
                        {post.topic}
                      </span>
                      <span className="post-date">{post.date_str}</span>
                    </div>
                    
                    <p className="post-text">
                      {post.text ? (post.text.length > 60 ? post.text.substring(0, 60) + "..." : post.text) : "Sin texto"}
                    </p>
                    
                    <div className="post-stats">
                       <div className="stat-item">
                          <span>👁️</span> {post.views.toLocaleString()}
                       </div>
                       <div className={`sentiment-badge ${post.sentiment ? post.sentiment.toLowerCase() : 'neutral'}`}>
                          {post.sentiment}
                       </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      {/* 3. MODAL DE DETALLE (Overlay) */}
      {selectedPost && (
        <div className="modal-overlay" onClick={() => setSelectedPost(null)}>
          <div className="modal-card glass" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedPost(null)}>
              <Icons.Close />
            </button>
            
            <div className="modal-header">
              <div className={`network-icon-wrapper large ${selectedPost.network.toLowerCase()}`}>
                 {selectedPost.network === 'TikTok' && <Icons.TikTok />}
                 {selectedPost.network === 'Instagram' && <Icons.Instagram />}
                 {selectedPost.network === 'Twitter' && <Icons.Twitter />}
              </div>
              <div>
                <h3 style={{margin: 0}}>{selectedPost.network} Post</h3>
                <span className="post-date">{selectedPost.date_str}</span>
              </div>
            </div>

            <div className="modal-body">
               <div className="modal-tags">
                  <span className="topic-tag big" style={{borderColor: topicColors[selectedPost.topic], color: topicColors[selectedPost.topic]}}>
                    {selectedPost.topic}
                  </span>
                  <span className={`sentiment-badge big ${selectedPost.sentiment.toLowerCase()}`}>
                    {selectedPost.sentiment}
                  </span>
               </div>

               <p className="modal-text">"{selectedPost.text}"</p>

               <div className="modal-metrics-grid">
                  <div className="metric-box">
                    <span className="metric-label">Vistas</span>
                    <span className="metric-val">{selectedPost.views.toLocaleString()}</span>
                  </div>
                  <div className="metric-box">
                    <span className="metric-label">Likes</span>
                    <span className="metric-val">{selectedPost.likes.toLocaleString()}</span>
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* ESTILOS INLINE PARA EL MODAL (Para asegurar que funcione sin tocar CSS externo) */}
      <style>{`
        .modal-overlay {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.8); backdrop-filter: blur(5px);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000; animation: fadeIn 0.2s;
        }
        .modal-card {
          width: 90%; max-width: 500px;
          background: #1e293b; border: 1px solid rgba(255,255,255,0.1);
          position: relative; padding: 2rem;
          animation: slideUp 0.3s;
        }
        .modal-close {
          position: absolute; top: 1rem; right: 1rem;
          background: transparent; border: none; color: #fff;
          font-size: 1.2rem; cursor: pointer;
        }
        .modal-header { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
        .network-icon-wrapper.large { width: 60px; height: 60px; font-size: 2rem; }
        .modal-tags { display: flex; gap: 10px; margin-bottom: 1.5rem; }
        .topic-tag.big { font-size: 0.9rem; padding: 4px 12px; border: 1px solid; }
        .modal-text { font-size: 1.1rem; line-height: 1.6; color: #f1f5f9; margin-bottom: 2rem; font-style: italic; }
        .modal-metrics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .metric-box { background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 12px; text-align: center; }
        .metric-label { display: block; font-size: 0.8rem; color: #94a3b8; text-transform: uppercase; }
        .metric-val { font-size: 1.5rem; font-weight: bold; color: #fff; }
        
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        
        .feed-item.clickable { cursor: pointer; }
        .nav-label { margin-top: 1.5rem; margin-bottom: 0.5rem; padding-left: 15px; font-size: 0.75rem; color: var(--text-secondary); letter-spacing: 1px; font-weight: 600; }
        .nav-item { display: flex; align-items: center; gap: 10px; }
      `}</style>
    </div>
  );
}

export default App;
