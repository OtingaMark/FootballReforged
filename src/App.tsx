import { useMemo, useState } from 'react'
import { ArrowRight, Crown, Flame, LockKeyhole, ShieldCheck, Trophy, UserRound, X } from 'lucide-react'
import { supabase } from './lib/supabase'

type Fixture = { id: string; home: string; away: string; league: string; kickoff: string; homeScore: number; awayScore: number }

const fixtures: Fixture[] = [
  { id: 'villa-leeds', home: 'Aston Villa', away: 'Leeds United', league: 'Premier League', kickoff: 'UPCOMING', homeScore: 2, awayScore: 2 },
  { id: 'everton-sunderland', home: 'Everton', away: 'Sunderland', league: 'Premier League', kickoff: 'UPCOMING', homeScore: 3, awayScore: 1 },
  { id: 'fulham-brighton', home: 'Fulham', away: 'Brighton', league: 'Premier League', kickoff: 'UPCOMING', homeScore: 0, awayScore: 3 },
]

function App() {
  const [activeTab, setActiveTab] = useState<'fixtures' | 'leaderboard'>('fixtures')
  const [selected, setSelected] = useState(fixtures[0])
  const [homeScore, setHomeScore] = useState(2)
  const [awayScore, setAwayScore] = useState(2)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const hasSupabase = Boolean(supabase)
  const previewPrediction = useMemo(() => `${homeScore}–${awayScore}`, [homeScore, awayScore])

  async function submitPrediction() {
    setMessage('')
    if (!supabase) {
      setMessage('Account services are not connected yet. Add your Supabase keys to enable member registration and prediction submission.')
      setAuthOpen(true)
      return
    }
    const { data } = await supabase.auth.getUser()
    if (!data.user) {
      setAuthOpen(true)
      setMessage('Create an account or sign in before submitting a prediction.')
      return
    }
    setBusy(true)
    const { error } = await supabase.from('predictions').upsert({
      user_id: data.user.id,
      fixture_id: selected.id,
      home_score: homeScore,
      away_score: awayScore,
    }, { onConflict: 'user_id,fixture_id' })
    setBusy(false)
    setMessage(error ? error.message : 'Prediction saved. Your season campaign starts here.')
  }

  async function authenticate() {
    if (!supabase) {
      setMessage('Supabase is not configured. Follow the setup steps in README.md first.')
      return
    }
    setBusy(true)
    const result = authMode === 'signup'
      ? await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    setMessage(result.error ? result.error.message : authMode === 'signup' ? 'Account created. Check your email if confirmation is enabled.' : 'You are signed in. Make your prediction.')
    if (!result.error) setAuthOpen(false)
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><img src="/images/football-reforged-app-icon.png" alt="Football Reforged mascot" /><span>FOOTBALL <b>REFORGED</b></span></a>
      <nav><button className={activeTab === 'fixtures' ? 'nav-active' : ''} onClick={() => setActiveTab('fixtures')}>Predictions</button><button className={activeTab === 'leaderboard' ? 'nav-active' : ''} onClick={() => setActiveTab('leaderboard')}>Leaderboard</button><a href="#how-it-works">How it works</a></nav>
      <button className="sign-in" onClick={() => { setAuthMode('login'); setAuthOpen(true) }}><UserRound size={16}/> Sign in</button>
    </header>

    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot"/> THE FANS' PREDICTION ARENA</div>
          <h1>Make your call.<br/><em>Earn your place.</em></h1>
          <p>Big opinions. Brave predictions. One season-long leaderboard. This is where football fans put their knowledge on the line.</p>
          <div className="hero-actions"><button className="primary" onClick={() => document.getElementById('predict')?.scrollIntoView({ behavior: 'smooth' })}>Make a prediction <ArrowRight size={17}/></button><button className="secondary" onClick={() => setActiveTab('leaderboard')}>View rankings</button></div>
          <div className="hero-proof"><span><ShieldCheck size={15}/> Free to play</span><span><Trophy size={15}/> Season rankings</span><span><Flame size={15}/> Matchday energy</span></div>
        </div>
        <div className="hero-art"><div className="art-glow"/><img src="/images/football-reforged-app-icon.png" alt="Football Reforged cartoon mascot" /><div className="art-caption"><b>THE GAME IS YOURS.</b><span>Predict. Compete. Reforge.</span></div></div>
      </section>

      <section className="ticker"><span>THIS IS YOUR MATCHDAY</span><i>✦</i><span>CALL THE SCORE</span><i>✦</i><span>CLIMB THE TABLE</span><i>✦</i><span>BACK YOUR FOOTBALL KNOWLEDGE</span></section>

      {activeTab === 'fixtures' ? <section className="content-grid" id="predict">
        <div className="fixture-column">
          <div className="section-heading"><div><div className="eyebrow">THE NEXT ROUND</div><h2>Pick your scores</h2></div><span className="round-pill">MATCHDAY 01</span></div>
          <div className="fixture-list">{fixtures.map(f => <button key={f.id} className={`fixture-row ${selected.id === f.id ? 'fixture-selected' : ''}`} onClick={() => { setSelected(f); setHomeScore(f.homeScore); setAwayScore(f.awayScore); }}>
            <div className="league-label">{f.league} <span>•</span> {f.kickoff}</div><div className="fixture-teams"><b>{f.home}</b><span>VS</span><b>{f.away}</b></div><div className="fixture-action">Predict <ArrowRight size={15}/></div>
          </button>)}</div>
          <div className="note"><LockKeyhole size={16}/><span>Predictions lock at kick-off. You can browse without an account, but you need to join to submit and earn points.</span></div>
        </div>

        <aside className="prediction-panel">
          <div className="panel-top"><div className="eyebrow">YOUR MATCHDAY CALL</div><span className="open-tag">OPEN</span></div>
          <h3>{selected.home}<br/><small>vs</small><br/>{selected.away}</h3>
          <div className="score-picker">
            <div><label>{selected.home}</label><div className="stepper"><button onClick={() => setHomeScore(Math.max(0, homeScore - 1))}>−</button><strong>{homeScore}</strong><button onClick={() => setHomeScore(Math.min(20, homeScore + 1))}>+</button></div></div>
            <span className="dash">:</span>
            <div><label>{selected.away}</label><div className="stepper"><button onClick={() => setAwayScore(Math.max(0, awayScore - 1))}>−</button><strong>{awayScore}</strong><button onClick={() => setAwayScore(Math.min(20, awayScore + 1))}>+</button></div></div>
          </div>
          <div className="your-call"><span>YOUR PREDICTION</span><b>{previewPrediction}</b></div>
          <button className="submit" onClick={submitPrediction} disabled={busy}>{busy ? 'Working…' : 'Submit prediction'} <ArrowRight size={17}/></button>
          <p className="panel-foot">Guest mode lets you try the experience. Sign in to save your call and join the season rankings.</p>
          {message && <div className="feedback">{message}</div>}
        </aside>
      </section> : <section className="leaderboard" id="leaderboard">
        <div className="section-heading"><div><div className="eyebrow">THE SEASON RACE</div><h2>Leaderboard</h2></div><span className="round-pill">SEASON 2026/27</span></div>
        <div className="leader-row leader-head"><span>RANK</span><span>SUPPORTER</span><span>POINTS</span><span>EXACT SCORES</span></div>
        <div className="empty-board"><Crown size={28}/><h3>The first place is still up for grabs.</h3><p>Join the season, submit your predictions and become the name everyone is chasing.</p><button className="primary" onClick={() => { setActiveTab('fixtures'); setAuthOpen(true) }}>Join the competition <ArrowRight size={16}/></button></div>
      </section>}

      <section className="how" id="how-it-works"><div className="eyebrow">SIMPLE AS THAT</div><h2>Know your football?<br/><em>Prove it.</em></h2><div className="steps"><article><span>01</span><h3>Call the score</h3><p>Pick a fixture and tell us how you think it ends. You can explore predictions as a guest.</p></article><article><span>02</span><h3>Join the game</h3><p>Create a free account to submit your calls. Your predictions are saved to your profile.</p></article><article><span>03</span><h3>Climb the table</h3><p>When results are confirmed, points are awarded and the season rankings move.</p></article></div></section>
    </main>

    <footer><div className="brand"><img src="/images/football-reforged-app-icon.png" alt=""/><span>FOOTBALL <b>REFORGED</b></span></div><span>For the love of the game. Built for the fans.</span><span>© {new Date().getFullYear()} Football Reforged</span></footer>

    {authOpen && <div className="modal-backdrop" onClick={() => setAuthOpen(false)}><div className="auth-modal" onClick={e => e.stopPropagation()}><button className="close" onClick={() => setAuthOpen(false)}><X size={19}/></button><img src="/images/football-reforged-app-icon.png" alt=""/><div className="eyebrow">YOUR SEASON STARTS HERE</div><h2>{authMode === 'signup' ? 'Join the Reforged.' : 'Welcome back.'}</h2><p>{authMode === 'signup' ? 'Create your free account to save predictions and compete all season.' : 'Sign in to get back to your predictions.'}</p>
      {authMode === 'signup' && <input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your display name"/>}
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address"/>
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password (at least 6 characters)"/>
      <button className="submit" onClick={authenticate} disabled={busy}>{busy ? 'Please wait…' : authMode === 'signup' ? 'Create my account' : 'Sign in'} <ArrowRight size={16}/></button>
      <button className="switch-auth" onClick={() => setAuthMode(authMode === 'signup' ? 'login' : 'signup')}>{authMode === 'signup' ? 'Already a member? Sign in' : 'New here? Create an account'}</button>
      {!hasSupabase && <small className="setup-hint">Demo preview — connect Supabase to activate secure accounts and saved predictions.</small>}
    </div></div>}
  </div>
}

export default App
