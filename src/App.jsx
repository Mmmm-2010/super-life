import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard, Wallet, CloudSun, ArrowLeftRight, Moon, Sun,
  LogIn, LogOut, Plus, Trash2, Eye, EyeOff, Clock, Download
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './supabaseClient';

const TEXTS = {
  uz: {
    dashboard: 'Bosh sahifa',
    finance: 'Moliya',
    weather: 'Ob-havo',
    currency: 'Valyuta',
    prayer: 'Namoz vaqtlari',
    balance: 'Umumiy balans',
    income: 'Daromad',
    expense: 'Xarajat',
    addTx: "Qo'shish",
    desc: 'Tavsif (masalan, Tushlik)',
    amount: 'Summa',
    category: 'Kategoriya',
    date: 'Sana',
    login: 'Kirish',
    register: "Ro'yxatdan o'tish",
    logout: 'Chiqish',
    localMode: 'Lokal rejim',
    synced: 'Supabase ulandi',
    city: 'Shahar',
    search: 'Qidirish',
    noTx: "Hozircha tranzaksiyalar yo'q",
    exportCsv: 'CSV eksport',
    convert: 'Konvertatsiya',
  },
  en: {
    dashboard: 'Dashboard',
    finance: 'Finance',
    weather: 'Weather',
    currency: 'Currency',
    prayer: 'Prayer Times',
    balance: 'Total Balance',
    income: 'Income',
    expense: 'Expense',
    addTx: 'Add',
    desc: 'Description (e.g., Lunch)',
    amount: 'Amount',
    category: 'Category',
    date: 'Date',
    login: 'Login',
    register: 'Sign Up',
    logout: 'Logout',
    localMode: 'Local mode',
    synced: 'Supabase synced',
    city: 'City',
    search: 'Search',
    noTx: 'No transactions yet',
    exportCsv: 'Export CSV',
    convert: 'Convert',
  },
  ru: {
    dashboard: 'Главная',
    finance: 'Финансы',
    weather: 'Погода',
    currency: 'Валюта',
    prayer: 'Время намаза',
    balance: 'Общий баланс',
    income: 'Доход',
    expense: 'Расход',
    addTx: 'Добавить',
    desc: 'Описание (например, Обед)',
    amount: 'Сумма',
    category: 'Категория',
    date: 'Дата',
    login: 'Войти',
    register: 'Регистрация',
    logout: 'Выйти',
    localMode: 'Локальный режим',
    synced: 'Supabase подключен',
    city: 'Город',
    search: 'Поиск',
    noTx: 'Транзакций пока нет',
    exportCsv: 'Экспорт CSV',
    convert: 'Конвертация',
  },
};

const CATEGORIES = ['Oziq-ovqat', 'Transport', 'Xaridlar', "Ta'lim", "Sog'liq", 'Maosh', 'Boshqa'];

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [lang, setLang] = useState('uz');
  const [theme, setTheme] = useState('dark');
  const [hideBalance, setHideBalance] = useState(false);
  const [now, setNow] = useState(new Date());

  // Auth
  const [user, setUser] = useState(null);
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');

  // Finance
  const [transactions, setTransactions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('myday_tx') || '[]');
    } catch {
      return [];
    }
  });
  const [txType, setTxType] = useState('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txCat, setTxCat] = useState('Oziq-ovqat');
  const [txCurrency, setTxCurrency] = useState('UZS');
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));

  // Weather
  const [city, setCity] = useState('Tashkent');
  const [weather, setWeather] = useState(null);
  const [weatherErr, setWeatherErr] = useState('');

  // Currency
  const [rates, setRates] = useState(null);
  const [convAmt, setConvAmt] = useState('100');
  const [fromCur, setFromCur] = useState('USD');
  const [toCur, setToCur] = useState('UZS');

  // Prayer
  const [prayerTimes, setPrayerTimes] = useState(null);

  const t = TEXTS[lang] || TEXTS.uz;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Supabase Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data?.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener?.subscription?.unsubscribe();
  }, []);

  // Load transactions from Supabase when signed in
  const loadTransactions = useCallback(async () => {
    if (!user || !supabase) return;
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });
    if (!error && data) {
      setTransactions(data);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadTransactions();
    }
  }, [user, loadTransactions]);

  // Save locally when guest
  useEffect(() => {
    if (!user) {
      localStorage.setItem('myday_tx', JSON.stringify(transactions));
    }
  }, [transactions, user]);

  // Fetch Weather (Open-Meteo)
  const fetchWeather = useCallback(async (cityName) => {
    try {
      setWeatherErr('');
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1`
      );
      const geoData = await geoRes.json();
      if (!geoData.results || !geoData.results.length) {
        setWeatherErr('Shahar topilmadi');
        return;
      }
      const { latitude, longitude, name, country } = geoData.results[0];
      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto`
      );
      const wData = await wRes.json();
      setWeather({ name, country, ...wData });
    } catch {
      setWeatherErr('Ob-havo API xatosi');
    }
  }, []);

  // Fetch Currency Rates
  const fetchRates = useCallback(async () => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      const data = await res.json();
      if (data && data.rates) setRates(data.rates);
    } catch {
      // ignore
    }
  }, []);

  // Fetch Prayer Times (Aladhan)
  const fetchPrayer = useCallback(async (cityName) => {
    try {
      const res = await fetch(
        `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(cityName)}&country=Uzbekistan&method=2`
      );
      const data = await res.json();
      if (data?.data?.timings) setPrayerTimes(data.data.timings);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchWeather('Tashkent');
    fetchRates();
    fetchPrayer('Tashkent');
  }, [fetchWeather, fetchRates, fetchPrayer]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    if (!supabase) {
      setAuthMsg("Supabase .env sozlanmagan");
      return;
    }
    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthMsg(error.message);
      else setAuthModal(false);
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setAuthMsg(error.message);
      else setAuthMsg("Ro'yxatdan o'tish muvaffaqiyatli! Emailingizni tekshiring.");
    }
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  };

  const handleAddTx = async (e) => {
    e.preventDefault();
    const num = parseFloat(txAmount);
    if (!num || num <= 0) return;

    const newTx = {
      type: txType,
      amount: num,
      currency: txCurrency,
      category: txCat,
      description: txDesc.trim() || txCat,
      date: txDate,
    };

    if (user && supabase) {
      const { data, error } = await supabase
        .from('transactions')
        .insert([{ ...newTx, user_id: user.id }])
        .select()
        .single();
      if (!error && data) {
        setTransactions((prev) => [data, ...prev]);
      }
    } else {
      setTransactions((prev) => [{ ...newTx, id: crypto.randomUUID() }, ...prev]);
    }
    setTxAmount('');
    setTxDesc('');
  };

  const handleDeleteTx = async (id) => {
    if (user && supabase) {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (!error) setTransactions((prev) => prev.filter((x) => x.id !== id));
    } else {
      setTransactions((prev) => prev.filter((x) => x.id !== id));
    }
  };

 const exportCsv = () => {
  const header = 'Date,Type,Category,Description,Amount,Currency\n';

  const rows = transactions
    .map((x) => `${x.date},${x.type},${x.category},"${x.description || ''}",${x.amount},${x.currency}`)
    .join('\n');

  const blob = new Blob([header + rows], {
    type: 'text/csv;charset=utf-8;'
  });

  const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'myday-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalIncome = transactions
    .filter((x) => x.type === 'income')
    .reduce((s, x) => s + Number(x.amount || 0), 0);
  const totalExpense = transactions
    .filter((x) => x.type === 'expense')
    .reduce((s, x) => s + Number(x.amount || 0), 0);
  const balance = totalIncome - totalExpense;

  const fmt = (n) => (hideBalance ? '••••••' : Number(n).toLocaleString('uz-UZ'));

  const convertedValue =
    rates && rates[fromCur] && rates[toCur]
      ? ((parseFloat(convAmt) || 0) / rates[fromCur]) * rates[toCur]
      : 0;

  return (
    <>
      <div className="aurora-bg" />
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-badge">M</div>
            <span>MyDay 2.0</span>
          </div>
          {[
            { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
            { id: 'finance', label: t.finance, icon: Wallet },
            { id: 'weather', label: t.weather, icon: CloudSun },
            { id: 'currency', label: t.currency, icon: ArrowLeftRight },
            { id: 'prayer', label: t.prayer, icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </aside>

        <main className="main">
          <header className="topbar">
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                {now.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </h1>
              <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
                {now.toLocaleDateString('uz-UZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                {' • '}
                <span style={{ color: user ? 'var(--green)' : 'var(--amber)' }}>
                  {user ? `${t.synced} (${user.email})` : t.localMode}
                </span>
              </p>
            </div>
            <div className="top-actions">
              <select
                className="select"
                style={{ width: 'auto' }}
                value={lang}
                onChange={(e) => setLang(e.target.value)}
              >
                <option value="uz">UZ</option>
                <option value="en">EN</option>
                <option value="ru">RU</option>
              </select>
              <button className="btn" onClick={() => setHideBalance((h) => !h)} title="Balansni yashirish">
                {hideBalance ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
              <button className="btn" onClick={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}>
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              {user ? (
                <button className="btn btn-danger" onClick={handleLogout}>
                  <LogOut size={16} /> {t.logout}
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => setAuthModal(true)}>
                  <LogIn size={16} /> {t.login}
                </button>
              )}
            </div>
          </header>

          {tab === 'dashboard' && (
            <>
              <div className="grid-4">
                <div className="hero-card">
                  <div className="kpi-label">{t.balance}</div>
                  <div className="kpi-value">{fmt(balance)} UZS</div>
                </div>
                <div className="card">
                  <div className="kpi-label">{t.income}</div>
                  <div className="kpi-value" style={{ color: 'var(--green)' }}>+{fmt(totalIncome)}</div>
                </div>
                <div className="card">
                  <div className="kpi-label">{t.expense}</div>
                  <div className="kpi-value" style={{ color: 'var(--red)' }}>-{fmt(totalExpense)}</div>
                </div>
                <div className="card">
                  <div className="kpi-label">{weather ? `${weather.name}` : t.weather}</div>
                  <div className="kpi-value">
                    {weather ? `${Math.round(weather.current.temperature_2m)}°C` : '—'}
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <h3 style={{ marginBottom: 12 }}>{t.finance}</h3>
                  {transactions.length === 0 ? (
                    <p style={{ color: 'var(--muted)' }}>{t.noTx}</p>
                  ) : (
                    transactions.slice(0, 5).map((tx) => (
                      <div className="tx-row" key={tx.id}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{tx.description}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {tx.category} • {tx.date}
                          </div>
                        </div>
                        <span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                          {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)} {tx.currency}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="card">
                  <h3 style={{ marginBottom: 12 }}>{t.currency} (1 USD)</h3>
                  {rates ? (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {['UZS', 'EUR', 'RUB', 'GBP', 'TRY'].map((code) => (
                        <div className="tx-row" key={code} style={{ padding: '8px 0' }}>
                          <span style={{ fontWeight: 600 }}>{code}</span>
                          <span>{Number(rates[code]).toLocaleString('uz-UZ', { maximumFractionDigits: 2 })}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--muted)' }}>Yuklanmoqda...</p>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'finance' && (
            <div className="grid-2">
              <form className="card" onSubmit={handleAddTx} style={{ display: 'grid', gap: 12 }}>
                <h3>{t.addTx}</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`btn ${txType === 'expense' ? 'btn-danger' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setTxType('expense')}
                  >
                    {t.expense}
                  </button>
                  <button
                    type="button"
                    className={`btn ${txType === 'income' ? 'btn-primary' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setTxType('income')}
                  >
                    {t.income}
                  </button>
                </div>
                <input
                  className="input"
                  type="number"
                  placeholder={t.amount}
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  required
                />
                <input
                  className="input"
                  placeholder={t.desc}
                  value={txDesc}
                  onChange={(e) => setTxDesc(e.target.value)}
                />
                <select className="select" value={txCat} onChange={(e) => setTxCat(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select className="select" value={txCurrency} onChange={(e) => setTxCurrency(e.target.value)}>
                    <option value="UZS">UZS</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="RUB">RUB</option>
                  </select>
                  <input className="input" type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> {t.addTx}
                </button>
              </form>

              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3>{t.finance}</h3>
                  <button className="btn" onClick={exportCsv}>
                    <Download size={15} /> {t.exportCsv}
                  </button>
                </div>
                {transactions.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>{t.noTx}</p>
                ) : (
                  transactions.map((tx) => (
                    <div className="tx-row" key={tx.id}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{tx.description}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                          {tx.category} • {tx.date}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                          {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)} {tx.currency}
                        </span>
                        <button className="btn btn-danger" style={{ padding: 6 }} onClick={() => handleDeleteTx(tx.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'weather' && (
            <div className="card">
              <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
                <input
                  className="input"
                  placeholder={t.city}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
                <button className="btn btn-primary" onClick={() => fetchWeather(city)}>
                  {t.search}
                </button>
              </div>
              {weatherErr && <p style={{ color: 'var(--red)', marginBottom: 12 }}>{weatherErr}</p>}
              {weather && (
                <>
                  <div className="hero-card" style={{ marginBottom: 16 }}>
                    <div className="kpi-label">{weather.name}, {weather.country}</div>
                    <div className="kpi-value" style={{ fontSize: '2.6rem' }}>
                      {Math.round(weather.current.temperature_2m)}°C
                    </div>
                    <p style={{ opacity: 0.9, marginTop: 6 }}>
                      Namlik: {weather.current.relative_humidity_2m}% • Shamol: {weather.current.wind_speed_10m} km/h
                    </p>
                  </div>
                  <div className="prayer-grid">
                    {weather.daily.time.map((day, idx) => (
                      <div className="prayer-box" key={day}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{day}</div>
                        <div style={{ fontWeight: 700, marginTop: 6 }}>
                          {Math.round(weather.daily.temperature_2m_max[idx])}° / {Math.round(weather.daily.temperature_2m_min[idx])}°
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'currency' && (
            <div className="card" style={{ maxWidth: 520 }}>
              <h3 style={{ marginBottom: 14 }}>{t.convert}</h3>
              <div style={{ display: 'grid', gap: 12 }}>
                <input
                  className="input"
                  type="number"
                  value={convAmt}
                  onChange={(e) => setConvAmt(e.target.value)}
                />
                <div style={{ display: 'flex', gap: 10 }}>
                  <select className="select" value={fromCur} onChange={(e) => setFromCur(e.target.value)}>
                    {rates && Object.keys(rates).slice(0, 60).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className="select" value={toCur} onChange={(e) => setToCur(e.target.value)}>
                    {rates && Object.keys(rates).slice(0, 60).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="hero-card">
                  <div className="kpi-label">{convAmt} {fromCur} =</div>
                  <div className="kpi-value">
                    {convertedValue.toLocaleString('uz-UZ', { maximumFractionDigits: 2 })} {toCur}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'prayer' && (
            <div className="card">
              <h3>{t.prayer} — {city}</h3>
              {prayerTimes ? (
                <div className="prayer-grid">
                  {[
                    { name: 'Bomdod', key: 'Fajr' },
                    { name: 'Peshin', key: 'Dhuhr' },
                    { name: 'Asr', key: 'Asr' },
                    { name: 'Shom', key: 'Maghrib' },
                    { name: 'Xufton', key: 'Isha' },
                  ].map((p) => (
                    <div className="prayer-box" key={p.key}>
                      <div className="kpi-label">{p.name}</div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: 6 }}>
                        {prayerTimes[p.key]}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--muted)', marginTop: 12 }}>Yuklanmoqda...</p>
              )}
            </div>
          )}
        </main>
      </div>

      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAuth} style={{ display: 'grid', gap: 12 }}>
            <h3>{authMode === 'login' ? t.login : t.register}</h3>
            <input
              className="input"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="input"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {authMsg && <p style={{ fontSize: '0.85rem', color: 'var(--amber)' }}>{authMsg}</p>}
            <button type="submit" className="btn btn-primary">
              {authMode === 'login' ? t.login : t.register}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setAuthMode((m) => (m === 'login' ? 'register' : 'login'))}
            >
              {authMode === 'login' ? t.register : t.login}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
