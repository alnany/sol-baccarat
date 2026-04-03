import { useCallback, useEffect, useRef, useState } from 'react';

export type Phase = 'betting' | 'locked' | 'resolved';
export type BetSide = 'UP' | 'DOWN' | 'FLAT';

export interface RoundResult {
  side: 'UP' | 'DOWN' | 'FLAT';
  startPrice: number;
  endPrice: number;
  pct: number;
}

export interface HistoryEntry {
  round: number;
  result: RoundResult;
  bet: BetSide | null;
  wager: number;
  payout: number;
}

const ROUND_MS = 20_000;
const BET_MS = 10_000;
const FLAT_THRESHOLD = 0.0002; // 0.02%

const PAYOUTS: Record<BetSide, number> = {
  UP: 1.95,
  DOWN: 1.95,
  FLAT: 18,
};

export function useGameLoop(currentPrice: number | null) {
  const [phase, setPhase] = useState<Phase>('betting');
  const [timeLeft, setTimeLeft] = useState(BET_MS / 1000);
  const [round, setRound] = useState(1);
  const [startPrice, setStartPrice] = useState<number | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [bet, setBet] = useState<BetSide | null>(null);
  const [wager, setWager] = useState<number>(0.1);
  const [balance, setBalance] = useState<number>(10); // demo SOL balance
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastPayout, setLastPayout] = useState<number | null>(null);

  const phaseRef = useRef<Phase>('betting');
  const startPriceRef = useRef<number | null>(null);
  const betRef = useRef<BetSide | null>(null);
  const wagerRef = useRef<number>(0.1);
  const currentPriceRef = useRef<number | null>(null);
  const roundRef = useRef(1);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseStartRef = useRef<number>(Date.now());

  useEffect(() => { currentPriceRef.current = currentPrice; }, [currentPrice]);
  useEffect(() => { betRef.current = bet; }, [bet]);
  useEffect(() => { wagerRef.current = wager; }, [wager]);

  const resolve = useCallback(() => {
    const end = currentPriceRef.current;
    const start = startPriceRef.current;
    if (!end || !start) return;

    const pct = (end - start) / start;
    let side: 'UP' | 'DOWN' | 'FLAT';
    if (Math.abs(pct) <= FLAT_THRESHOLD) side = 'FLAT';
    else if (pct > 0) side = 'UP';
    else side = 'DOWN';

    const r: RoundResult = { side, startPrice: start, endPrice: end, pct };
    setResult(r);

    const myBet = betRef.current;
    const myWager = wagerRef.current;
    let payout = 0;
    if (myBet && myBet === side) {
      payout = myWager * PAYOUTS[myBet];
    }
    setLastPayout(myBet ? (payout - myWager) : null);
    if (myBet) {
      setBalance((b) => parseFloat((b - myWager + payout).toFixed(4)));
    }

    setHistory((h) => [
      {
        round: roundRef.current,
        result: r,
        bet: myBet,
        wager: myBet ? myWager : 0,
        payout,
      },
      ...h.slice(0, 9),
    ]);

    phaseRef.current = 'resolved';
    setPhase('resolved');
  }, []);

  const startRound = useCallback(() => {
    roundRef.current += 1;
    setRound(roundRef.current);
    setBet(null);
    setResult(null);
    setLastPayout(null);
    startPriceRef.current = null;
    setStartPrice(null);
    phaseRef.current = 'betting';
    setPhase('betting');
    phaseStartRef.current = Date.now();
    setTimeLeft(BET_MS / 1000);
  }, []);

  // Main tick loop
  useEffect(() => {
    tickRef.current = setInterval(() => {
      const elapsed = Date.now() - phaseStartRef.current;

      if (phaseRef.current === 'betting') {
        const remaining = Math.max(0, BET_MS - elapsed);
        setTimeLeft(Math.ceil(remaining / 1000));

        if (elapsed >= BET_MS) {
          // Lock price
          const lockPrice = currentPriceRef.current;
          startPriceRef.current = lockPrice;
          setStartPrice(lockPrice);
          phaseRef.current = 'locked';
          setPhase('locked');
          phaseStartRef.current = Date.now();
          setTimeLeft(ROUND_MS / 2000);
        }
      } else if (phaseRef.current === 'locked') {
        const remaining = Math.max(0, (ROUND_MS - BET_MS) - elapsed);
        setTimeLeft(Math.ceil(remaining / 1000));

        if (elapsed >= ROUND_MS - BET_MS) {
          resolve();
          phaseStartRef.current = Date.now();
        }
      } else if (phaseRef.current === 'resolved') {
        const remaining = Math.max(0, 3000 - elapsed);
        setTimeLeft(Math.ceil(remaining / 1000));
        if (elapsed >= 3000) {
          startRound();
          phaseStartRef.current = Date.now();
        }
      }
    }, 100);

    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [resolve, startRound]);

  const placeBet = useCallback((side: BetSide) => {
    if (phaseRef.current !== 'betting') return;
    if (wagerRef.current > balance) return;
    setBet(side);
  }, [balance]);

  return {
    phase,
    timeLeft,
    round,
    startPrice,
    result,
    bet,
    wager,
    setWager,
    balance,
    history,
    lastPayout,
    placeBet,
    PAYOUTS,
    BET_MS,
    ROUND_MS,
  };
}
