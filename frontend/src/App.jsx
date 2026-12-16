import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const isTeacher = window.location.pathname.startsWith('/teacher');

  const [todos, setTodos] = useState([]);
  const [link, setLink] = useState('');
  const [loading, setLoading] = useState(true);

  const [activeTestUrl, setActiveTestUrl] = useState(null);
  const [isBlocked, setIsBlocked] = useState(false);

  // Ogohlantirish modali holatlari
  const [warningReason, setWarningReason] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);

  const violationCountRef = useRef(0);
  const isWarningActiveRef = useRef(false);

  useEffect(() => {
    fetchTodos();
  }, []);

  // Ogohlantirish modalini 5 soniyadan keyin avtomatik yopish
  useEffect(() => {
    if (secondsLeft <= 0) {
      setWarningReason('');
      isWarningActiveRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [secondsLeft]);

  // Test paytida qoidabuzarliklarni kuzatish
  useEffect(() => {
    if (!activeTestUrl || isBlocked) return;

    const triggerViolation = (reason) => {
      if (isWarningActiveRef.current) return;

      violationCountRef.current += 1;

      if (violationCountRef.current === 1) {
        isWarningActiveRef.current = true;
        setWarningReason(reason);
        setSecondsLeft(5);
      } else {
        setWarningReason('');
        setSecondsLeft(0);
        setIsBlocked(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerViolation(
          "Boshqa oynaga (tabga) o‘tdingiz yoki brauzerni yig‘ib qo‘ydingiz!"
        );
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        triggerViolation("To‘liq ekran (Fullscreen) rejimidan chiqib ketdingiz!");
      }
    };

    const focusInterval = setInterval(() => {
      if (!document.hasFocus()) {
        triggerViolation(
          "Boshqa dasturga o‘tdingiz yoki Windows / Alt+Tab tugmasini bosdingiz!"
        );
      }
    }, 300);

    const handleKeyDown = (e) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.key === 'Escape' ||
        e.key === 'Tab' ||
        /^F\d+$/.test(e.key)
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      clearInterval(focusInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [activeTestUrl, isBlocked]);

  const fetchTodos = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/todos`);
      setTodos(res.data);
    } catch (err) {
      console.error('Yuklashda xato:', err);
    } finally {
      setLoading(false);
    }
  };

  const addTodo = async (e) => {
    e.preventDefault();
    if (!link.trim()) return;

    let formattedUrl = link.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    try {
      const res = await axios.post(`${API_URL}/api/todos`, {
        text: formattedUrl,
      });
      setTodos([res.data, ...todos]);
      setLink('');
    } catch (err) {
      console.error("Qo'shishda xato:", err);
    }
  };

  const deleteTodo = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/todos/${id}`);
      setTodos(todos.filter((t) => t._id !== id));
    } catch (err) {
      console.error("O'chirishda xato:", err);
    }
  };

  const getEmbedUrl = (url) => {
    if (url.includes('docs.google.com/forms') && !url.includes('embedded=true')) {
      return url.includes('?') ? `${url}&embedded=true` : `${url}?embedded=true`;
    }
    return url;
  };

  const startTest = async (url) => {
    violationCountRef.current = 0;
    isWarningActiveRef.current = false;
    setWarningReason('');
    setSecondsLeft(0);
    setIsBlocked(false);
    setActiveTestUrl(getEmbedUrl(url));

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (navigator.keyboard && navigator.keyboard.lock) {
        await navigator.keyboard.lock(['Escape']);
      }
    } catch (err) {
      console.error('Fullscreen/Keyboard lock xatosi:', err);
    }
  };

  // --- TEST EKRANI ---
  if (activeTestUrl) {
    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          background: '#fff',
          zIndex: 9999,
        }}
      >
        {/* 1-marta ogohlantirish modali (5 soniya) */}
        {warningReason && !isBlocked && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 10000,
              padding: '20px',
            }}
          >
            <div
              style={{
                background: '#fff',
                borderTop: '6px solid #f59e0b',
                borderRadius: '12px',
                padding: '28px 32px',
                maxWidth: '460px',
                width: '100%',
                textAlign: 'center',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
              }}
            >
              <h2 style={{ color: '#d97706', margin: '0 0 12px', fontSize: '1.6rem' }}>
                ⚠️ OGOHLANTIRISH (1/2)
              </h2>
              <p style={{ fontSize: '1.1rem', color: '#1f2937', margin: '0 0 12px' }}>
                <strong>Sabab:</strong> {warningReason}
              </p>
              <p style={{ fontSize: '0.95rem', color: '#dc2626', margin: '0 0 16px' }}>
                Keyingi safar qoidani buzsangiz, test avtomatik ravishda bloklanadi!
              </p>
              <div
                style={{
                  display: 'inline-block',
                  background: '#fef3c7',
                  color: '#92400e',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontWeight: 'bold',
                }}
              >
                {secondsLeft} soniyadan keyin yopiladi...
              </div>
            </div>
          </div>
        )}

        {/* 2-marta: Bloklangan ekran */}
        {isBlocked ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              textAlign: 'center',
              background: '#fef2f2',
              padding: '20px',
            }}
          >
            <h1 style={{ color: '#dc2626', fontSize: '2.2rem', margin: '0 0 12px' }}>
              🚫 TEST BLOKLANDI
            </h1>
            <p style={{ fontSize: '1.15rem', color: '#7f1d1d', maxWidth: '460px' }}>
              Ogohlantirishga qaramay qoidabuzarlik takrorlandi. Davom etish
              uchun o‘qituvchiga murojaat qiling.
            </p>
          </div>
        ) : (
          <iframe
            src={activeTestUrl}
            title="Google Form Test"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
            }}
          >
            Yuklanmoqda...
          </iframe>
        )}
      </div>
    );
  }

  // --- /teacher SAHIFASI (O'QITUVCHI PANELI) ---
  if (isTeacher) {
    return (
      <div className="container">
        <h1>O‘qituvchi paneli</h1>

        <form onSubmit={addTodo} className="todo-form">
          <input
            type="text"
            placeholder="Google Forms havolasini kiriting..."
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <button type="submit">Qo‘shish</button>
        </form>

        {loading ? (
          <p>Yuklanmoqda...</p>
        ) : todos.length === 0 ? (
          <p className="empty">Hozircha testlar yo‘q.</p>
        ) : (
          <ul className="todo-list">
            {todos.map((todo) => (
              <li key={todo._id} style={{ gap: '10px' }}>
                <span
                  style={{
                    wordBreak: 'break-all',
                    flex: 1,
                    fontSize: '0.9rem',
                    color: '#334155',
                  }}
                >
                  {todo.text}
                </span>
                <button
                  onClick={() => startTest(todo.text)}
                  style={{
                    background: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Testni boshlash
                </button>
                <button onClick={() => deleteTodo(todo._id)} className="delete-btn">
                  O‘chirish
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // --- HOME (/) SAHIFASI (O'QUVCHILAR UCHUN) ---
  return (
    <div className="container" style={{ textAlign: 'center' }}>
      <h1>Onlayn Test</h1>

      {loading ? (
        <p>Yuklanmoqda...</p>
      ) : todos.length === 0 ? (
        <p className="empty">Hozircha faol testlar yo‘q.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
          {todos.map((todo, index) => (
            <button
              key={todo._id}
              onClick={() => startTest(todo.text)}
              style={{
                background: '#16a34a',
                color: '#fff',
                border: 'none',
                padding: '14px 20px',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              {todos.length === 1 ? 'Testni boshlash' : `${index + 1}-testni boshlash`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;