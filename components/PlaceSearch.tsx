'use client';

import { useEffect, useId, useRef, useState } from 'react';

export interface Place { label: string; lat: number; lng: number }
interface Suggestion { placeId: string; main: string; secondary: string }

const newSession = () => crypto.randomUUID();

/** A place search box (Google Places, through /api/places). Picking a suggestion sets the place; typing again clears it. */
export function PlaceSearch({ id, value, onChange, near, onFocus }: {
  id: string;
  value: Place | null;
  onChange: (p: Place | null) => void;
  near?: { lat: number; lng: number };
  onFocus?: () => void;
}) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const session = useRef('');
  const [query, setQuery] = useState(value?.label ?? '');
  const [items, setItems] = useState<Suggestion[]>([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');

  // The browser refuses to submit until a place is chosen; the hidden lat/lng fields carry no validation of their own.
  useEffect(() => { input.current?.setCustomValidity(value ? '' : 'Choose a place from the list, or use your current location'); }, [value]);
  useEffect(() => { if (value) setQuery(value.label); }, [value]);

  useEffect(() => {
    if (value || query.trim().length < 2) { setItems([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      session.current ||= newSession();
      const params = new URLSearchParams({ q: query.trim(), session: session.current, ...(near ? { near: `${near.lat},${near.lng}` } : {}) });
      try {
        const res = await fetch(`/api/places?${params}`, { signal: ctrl.signal });
        const body = await res.json();
        if (!res.ok) { setItems([]); setMessage(res.status === 503 ? 'Place search is not set up here. Use your current location instead.' : body.error ?? 'Place search failed'); return; }
        setItems(body.suggestions); setActive(-1); setOpen(true);
        setMessage(body.suggestions.length ? '' : 'No places found in Kenya');
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setMessage('Place search failed. Check your connection.');
      }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query, value, near]);

  async function choose(s: Suggestion) {
    setOpen(false);
    setMessage('Finding it on the map…');
    try {
      const res = await fetch(`/api/places?${new URLSearchParams({ id: s.placeId, session: session.current })}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      onChange({ label: [s.main, s.secondary].filter(Boolean).join(', '), lat: body.lat, lng: body.lng });
      setMessage('');
    } catch {
      setMessage('Could not load that place. Try another.');
    }
    session.current = ''; // a lookup ends the billing session
  }

  function key(e: React.KeyboardEvent) {
    if (!open || !items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault(); choose(items[active]);
    } else if (e.key === 'Escape') setOpen(false);
  }

  return (
    <div className="place-search">
      <input
        ref={input} id={id} type="search" autoComplete="off" placeholder="Search for a place, market or street"
        role="combobox" aria-expanded={open && items.length > 0} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={query} required
        onChange={(e) => { setQuery(e.target.value); if (value) onChange(null); }}
        onFocus={() => { onFocus?.(); if (items.length) setOpen(true); }}
        onBlur={() => setOpen(false)} onKeyDown={key}
      />
      {open && items.length > 0 && (
        <ul id={listId} role="listbox" className="place-list">
          {items.map((s, i) => (
            <li key={s.placeId} id={`${listId}-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onClick={() => choose(s)} onMouseEnter={() => setActive(i)}>
              <strong>{s.main}</strong> <span>{s.secondary}</span>
            </li>
          ))}
          <li className="place-attribution" aria-hidden="true">Google Maps</li>
        </ul>
      )}
      {message && <p className="place-message" role="status">{message}</p>}
    </div>
  );
}
