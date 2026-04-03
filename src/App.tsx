import './App.css';
import { useSolPrice } from './useSolPrice';
import { useGameLoop, type BetSide } from './useGameLoop';
import { PriceChart } from './PriceChart';

const WAGER_OPTIONS = [0.05, 0.1, 0.25, 0.5, 1];

function App() {
  const { price, history } = useSolPrice();
  const {
    phase,
    timeLeft,
    round,
    startPrice,
    result,
    bet,
    wager,
    setWager,
    balance,
    history: roundHistory,
    lastPayout,
    placeBet,
    PAYOUTS,
  } = useGameLoop(price);

  const priceDelta = startPrice && price ? ((price - startPrice) / startPrice) * 100 : null;

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <span className="logo-icon">◎</span>
          <span className="logo-text">SOL<b>BACCARAT</b></span>
        </div>
        <div className="balance-box">
          <span className="balance-label">Balance</span>
          <span className="balance-val">◎ {balance.toFixed(3)}</span>
        </div>
      </header>

      {/* Price display */}
      <div className="price-band">
        <div className="price-main">
          {price ? `$${price.toFixed(2)}` : '—'}
        </div>
        {priceDelta !== null && (
          <div className={`price-delta ${priceDelta > 0 ? 'up' : priceDelta < 0 ? 'down' : 'flat'}`}>
            {priceDelta > 0 ? '▲' : priceDelta < 0 ? '▼' : '●'} {Math.abs(priceDelta).toFixed(4)}%
          </div>
        )}
        {startPrice && phase !== 'betting' && (
          <div className="start-price-label">Open: ${startPrice.toFixed(2)}</div>
        )}
      </div>

      {/* Chart */}
      <div className="chart-wrap">
        <PriceChart history={history} startPrice={startPrice} />
      </div>

      {/* Phase / timer */}
      <div className="phase-bar">
        <div className={`phase-tag phase-${phase}`}>
          {phase === 'betting' ? '🎲 PLACE BETS' : phase === 'locked' ? '🔒 LOCKED' : '✅ RESOLVED'}
        </div>
        <div className="timer">
          {phase === 'betting' && `${timeLeft}s to lock`}
          {phase === 'locked' && `${timeLeft}s remaining`}
          {phase === 'resolved' && `Next round in ${timeLeft}s`}
        </div>
        <div className="round-num">Round #{round}</div>
      </div>

      {/* Result banner */}
      {phase === 'resolved' && result && (
        <div className={`result-banner result-${result.side.toLowerCase()}`}>
          <span className="result-emoji">
            {result.side === 'UP' ? '🚀' : result.side === 'DOWN' ? '💀' : '😐'}
          </span>
          <span className="result-text">{result.side}</span>
          <span className="result-pct">
            {result.pct > 0 ? '+' : ''}{(result.pct * 100).toFixed(4)}%
          </span>
          {lastPayout !== null && (
            <span className={`result-payout ${lastPayout > 0 ? 'win' : 'loss'}`}>
              {lastPayout > 0 ? `+◎ ${lastPayout.toFixed(4)}` : `−◎ ${Math.abs(lastPayout).toFixed(4)}`}
            </span>
          )}
          {bet && !lastPayout && lastPayout !== 0 && (
            <span className="result-payout loss">—</span>
          )}
        </div>
      )}

      {/* Bet buttons */}
      <div className="bet-area">
        <div className="bet-buttons">
          {(['UP', 'DOWN', 'FLAT'] as BetSide[]).map((side) => (
            <button
              key={side}
              className={`bet-btn bet-${side.toLowerCase()} ${bet === side ? 'active' : ''} ${phase !== 'betting' ? 'disabled' : ''}`}
              onClick={() => placeBet(side)}
              disabled={phase !== 'betting'}
            >
              <span className="bet-icon">
                {side === 'UP' ? '🚀' : side === 'DOWN' ? '💀' : '😐'}
              </span>
              <span className="bet-side">{side}</span>
              <span className="bet-payout">{PAYOUTS[side]}×</span>
            </button>
          ))}
        </div>

        {/* Wager selector */}
        <div className="wager-row">
          <span className="wager-label">Wager (◎)</span>
          <div className="wager-chips">
            {WAGER_OPTIONS.map((v) => (
              <button
                key={v}
                className={`chip ${wager === v ? 'active' : ''}`}
                onClick={() => setWager(v)}
                disabled={phase !== 'betting'}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* History */}
      {roundHistory.length > 0 && (
        <div className="history">
          <div className="history-title">Recent Rounds</div>
          <div className="history-list">
            {roundHistory.map((h) => (
              <div key={h.round} className={`history-item result-${h.result.side.toLowerCase()}`}>
                <span className="h-round">#{h.round}</span>
                <span className="h-side">{h.result.side === 'UP' ? '🚀' : h.result.side === 'DOWN' ? '💀' : '😐'} {h.result.side}</span>
                <span className="h-pct">{h.result.pct > 0 ? '+' : ''}{(h.result.pct * 100).toFixed(3)}%</span>
                {h.bet && (
                  <span className={`h-outcome ${h.payout > 0 ? 'win' : 'loss'}`}>
                    {h.payout > h.wager ? `+◎${(h.payout - h.wager).toFixed(3)}` : `-◎${h.wager.toFixed(3)}`}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
