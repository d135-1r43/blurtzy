import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomError, RoomState } from './api';

const FINAL = new Set(['no-room', 'kicked', 'not-host']);

/** Keeps a socket to one room open. `hello` is re-sent after every reconnect; return null to just listen. */
export function useRoom(code: string, hello: () => object | null) {
  const [state, setState] = useState<RoomState | null>(null);
  const [error, setError] = useState<RoomError | null>(null);
  const [online, setOnline] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const helloRef = useRef(hello);
  helloRef.current = hello;

  useEffect(() => {
    let stopped = false;
    let retry = 0;
    let timer: ReturnType<typeof setTimeout>;

    const connect = () => {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${scheme}://${location.host}/ws/${encodeURIComponent(code)}`);
      socket.current = ws;
      ws.onopen = () => {
        retry = 0;
        setOnline(true);
        const first = helloRef.current();
        if (first) ws.send(JSON.stringify(first));
      };
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data) as RoomState | RoomError;
        if (message.t === 'state') {
          setError(null);
          setState({ ...message, endsAt: performance.now() + message.remainingMs });
        } else {
          if (FINAL.has(message.reason)) stopped = true;
          setError(message);
        }
      };
      ws.onclose = () => {
        setOnline(false);
        if (!stopped) timer = setTimeout(connect, Math.min(4000, 300 * 2 ** retry++));
      };
    };
    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      const ws = socket.current;
      if (ws) {
        ws.onmessage = ws.onclose = null;
        ws.onopen = () => ws.close();
        if (ws.readyState === WebSocket.OPEN) ws.close();
      }
    };
  }, [code]);

  const send = useCallback((message: object) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message));
  }, []);

  return { state, error, online, send };
}

/** Milliseconds left in the phase, updated ten times a second. */
export function useRemaining(state: RoomState | null) {
  const [now, setNow] = useState(() => performance.now());
  const endsAt = state?.endsAt ?? 0;
  const running = !!state && state.totalMs > 0;
  useEffect(() => {
    setNow(performance.now());
    if (!running) return;
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, [endsAt, running]);
  return Math.max(0, Math.min(state?.totalMs ?? 0, endsAt - now));
}
