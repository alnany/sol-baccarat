import { useEffect, useRef } from 'react';
import { createChart, LineSeries, type IChartApi, type ISeriesApi, type UTCTimestamp } from 'lightweight-charts';
import type { PricePoint } from './useSolPrice';

interface Props {
  history: PricePoint[];
  startPrice: number | null;
}

export function PriceChart({ history, startPrice }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const baselineRef = useRef<ISeriesApi<'Line'> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: 220,
      layout: { background: { color: 'transparent' }, textColor: '#888' },
      grid: { vertLines: { color: '#1a1a2e' }, horzLines: { color: '#1a1a2e' } },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: '#333' },
      timeScale: { borderColor: '#333', timeVisible: true },
      handleScroll: false,
      handleScale: false,
    });
    chartRef.current = chart;

    seriesRef.current = chart.addSeries(LineSeries, {
      color: '#9945FF',
      lineWidth: 2,
      priceLineVisible: false,
    });

    baselineRef.current = chart.addSeries(LineSeries, {
      color: '#ffffff22',
      lineWidth: 1,
      lineStyle: 2,
      priceLineVisible: false,
    });

    return () => chart.remove();
  }, []);

  useEffect(() => {
    if (!seriesRef.current || !chartRef.current) return;
    const seen = new Set<number>();
    const data = history
      .filter((p) => {
        const t = Math.floor(p.time / 1000);
        if (seen.has(t)) return false;
        seen.add(t);
        return true;
      })
      .map((p) => ({ time: Math.floor(p.time / 1000) as UTCTimestamp, value: p.price }))
      .sort((a, b) => (a.time as number) - (b.time as number));

    if (data.length > 0) {
      seriesRef.current.setData(data);
      chartRef.current.timeScale().fitContent();
    }
  }, [history]);

  useEffect(() => {
    if (!baselineRef.current || !startPrice || history.length === 0) return;
    const times = history.map((p) => Math.floor(p.time / 1000) as UTCTimestamp);
    const minT = Math.min(...(times as number[])) as UTCTimestamp;
    const maxT = Math.max(...(times as number[])) as UTCTimestamp;
    baselineRef.current.setData([
      { time: minT, value: startPrice },
      { time: maxT, value: startPrice },
    ]);
  }, [startPrice, history]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', borderRadius: 12, overflow: 'hidden', background: '#0d0d1a' }}
    />
  );
}
