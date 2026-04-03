import { useEffect, useRef, useState } from 'react';

export interface PricePoint {
  time: number; // epoch ms
  price: number;
}

export function useSolPrice() {
  const [price, setPrice] = useState<number | null>(null);
  const [history, setHistory] = useState<PricePoint[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const connect = () => {
      const ws = new WebSocket('wss://stream.binance.com:9443/ws/solusdt@trade');
      wsRef.current = ws;

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        const p = parseFloat(data.p);
        const t = data.T as number;
        setPrice(p);
        setHistory((prev) => {
          const next = [...prev, { time: t, price: p }];
          return next.slice(-600); // keep last 600 ticks (~5min)
        });
      };

      ws.onerror = () => ws.close();
      ws.onclose = () => {
        setTimeout(connect, 2000);
      };
    };

    connect();
    return () => wsRef.current?.close();
  }, []);

  return { price, history };
}
