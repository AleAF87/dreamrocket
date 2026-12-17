import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import FullCalendar from '@fullcalendar/react'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { DateSelectArg, EventDropArg, EventInput } from '@fullcalendar/core'
import type { EventResizeDoneArg } from '@fullcalendar/interaction'
import { DateTime, IANAZone } from 'luxon'
import { supabase } from '../lib/supabase'

type EventRow = { id: string; owner_id: string; owner_name: string; title: string; starts_at: string; ends_at: string; timezone: string; recurring: boolean; shared: boolean; until_date: string | null }
type Completion = { event_id: string; occurrence_date: string }
type Override = { event_id: string; occurrence_date: string; starts_at: string; ends_at: string }
type Occurrence = { event: EventRow; key: string; start: string; end: string; done: boolean }
const inputDate = (date: Date) => DateTime.fromJSDate(date).toFormat("yyyy-MM-dd'T'HH:mm")
const localDate = (date: DateTime) => date.toISODate() || ''
const deviceTimezone = (() => { const zone = Intl.DateTimeFormat().resolvedOptions().timeZone; return zone && IANAZone.isValidZone(zone) ? zone : '' })()
const availableTimezones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['America/Sao_Paulo', 'America/Manaus', 'America/Rio_Branco', 'Europe/Lisbon', 'UTC']

export function CalendarPage() {
  const [events, setEvents] = useState<EventRow[]>([])
  const [completed, setCompleted] = useState<Completion[]>([])
  const [overrides, setOverrides] = useState<Override[]>([])
  const [user, setUser] = useState<{ id: string; name: string } | null>(null)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [timezone, setTimezone] = useState(deviceTimezone)
  const [savedTimezone, setSavedTimezone] = useState('')
  const [timezoneReady, setTimezoneReady] = useState(Boolean(deviceTimezone))
  const [shared, setShared] = useState(false)
  const [recurring, setRecurring] = useState(false)
  const [days, setDays] = useState<number[]>([])
  const [filter, setFilter] = useState('all')
  const [kind, setKind] = useState('all')
  const [dayFilter, setDayFilter] = useState('')
  const [dialog, setDialog] = useState(false)
  const [selected, setSelected] = useState<Occurrence | null>(null)
  const [busy, setBusy] = useState(false)
  const [rangeEnd, setRangeEnd] = useState<DateTime>(() => DateTime.local().endOf('week').plus({ days: 1 }))
  const [visibleDay, setVisibleDay] = useState('')
  const reload = useCallback(async () => {
    if (!supabase) { setError('Configure o Supabase para acessar a agenda.'); return }
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) { setError('Entre novamente para acessar a agenda.'); return }
    if (!deviceTimezone) {
      const preference = await supabase.from('calendar_preferences').select('fallback_timezone').eq('user_id', auth.user.id).maybeSingle()
      if (preference.error) { setError('Não foi possível carregar seu fuso horário salvo. Verifique a configuração da agenda.'); setTimezoneReady(false); return }
      const saved = preference.data?.fallback_timezone || ''
      if (saved && IANAZone.isValidZone(saved)) { setSavedTimezone(saved); setTimezone(saved) }
      setTimezoneReady(true)
    }
    const [profile, eventResult, completionResult, overrideResult] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('id', auth.user.id).single(),
      supabase.from('calendar_events').select('*').order('starts_at'),
      supabase.from('calendar_completions').select('event_id,occurrence_date'),
      supabase.from('calendar_occurrence_overrides').select('*'),
    ])
    if (profile.error || eventResult.error || completionResult.error || overrideResult.error) { setError('Não foi possível carregar a agenda. Execute o calendar.sql atualizado no Supabase.'); return }
    setUser({ id: auth.user.id, name: profile.data.full_name }); setEvents(eventResult.data || []); setCompleted(completionResult.data || []); setOverrides(overrideResult.data || []); setError('')
  }, [])
  useEffect(() => { void reload() }, [reload])

  const occurrences = useMemo(() => {
    const all: Occurrence[] = []
    const horizon = DateTime.max(DateTime.local().endOf('day'), rangeEnd).plus({ days: 2 })
    for (const event of events) {
      const original = DateTime.fromISO(event.starts_at, { zone: 'utc' }).setZone(event.timezone)
      if (!original.isValid) continue
      const duration = DateTime.fromISO(event.ends_at).toMillis() - DateTime.fromISO(event.starts_at).toMillis()
      let current = original
      for (let count = 0; count < 10000; count++) {
        const key = localDate(current)
        if (event.until_date && key > event.until_date) break
        if (current > horizon) break
        const override = overrides.find((item) => item.event_id === event.id && item.occurrence_date === key)
        all.push({ event, key, start: override?.starts_at || current.toUTC().toISO()!, end: override?.ends_at || current.plus({ milliseconds: duration }).toUTC().toISO()!, done: completed.some((item) => item.event_id === event.id && item.occurrence_date === key) })
        if (!event.recurring) break
        current = current.plus({ weeks: 1 })
      }
    }
    return all
  }, [events, completed, overrides, rangeEnd])
  const filtered = occurrences.filter((item) => (filter === 'all' || item.event.owner_id === filter) && (kind === 'all' || (kind === 'routine') === item.event.recurring) && (!dayFilter || DateTime.fromISO(item.start).toLocal().toISODate() === dayFilter))
  const entries: EventInput[] = filtered.map((item) => ({ id: `${item.event.id}:${item.key}`, title: `${item.done ? '✓ ' : ''}${item.event.title}${item.event.shared && item.event.owner_id !== user?.id ? ` · ${item.event.owner_name}` : ''}`, start: item.start, end: item.end, backgroundColor: item.done ? '#8592a6' : item.event.shared ? '#9761bd' : '#3479cf', borderColor: 'transparent', editable: item.event.owner_id === user?.id && !item.done, extendedProps: { occurrence: item } }))
  const owners = Array.from(new Map(events.map((event) => [event.owner_id, event.owner_name])).entries())

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !user) return
    if (!timezone || !IANAZone.isValidZone(timezone)) { setError('Selecione sua localização para definir o horário do compromisso.'); return }
    const begin = DateTime.fromISO(start, { zone: timezone }); const finish = DateTime.fromISO(end, { zone: timezone })
    if (!title.trim() || !begin.isValid || !finish.isValid || finish <= begin || (recurring && days.length === 0)) { setError('Informe título, horários válidos e pelo menos um dia para a rotina.'); return }
    const weekdays = recurring ? days : [begin.weekday % 7]
    const rows = weekdays.map((day) => { const offset = (day - begin.weekday % 7 + 7) % 7; const actual = begin.plus({ days: offset }); return { owner_id: user.id, owner_name: user.name, title: title.trim(), starts_at: actual.toUTC().toISO(), ends_at: actual.plus({ milliseconds: finish.toMillis() - begin.toMillis() }).toUTC().toISO(), timezone, shared, recurring } })
    setBusy(true)
    if (!deviceTimezone && timezone !== savedTimezone) {
      const preference = await supabase.from('calendar_preferences').upsert({ user_id: user.id, fallback_timezone: timezone })
      if (preference.error) { setBusy(false); setError('Não foi possível salvar sua localização. Tente novamente.'); return }
      setSavedTimezone(timezone)
    }
    const result = await supabase.from('calendar_events').insert(rows); setBusy(false)
    if (result.error) { setError('Não foi possível salvar: ' + result.error.message); return }
    setDialog(false); setTitle(''); setDays([]); setShared(false); setRecurring(false); await reload()
  }
  async function complete(item: Occurrence) {
    if (!supabase) return
    const result = await supabase.from('calendar_completions').insert({ event_id: item.event.id, occurrence_date: item.key })
    if (result.error) { setError('Não foi possível concluir: ' + result.error.message); return }
    setSelected(null); await reload()
  }
  async function move(info: EventDropArg | EventResizeDoneArg) {
    if (!supabase || !info.event.start || !info.event.end) { info.revert(); return }
    const item = info.event.extendedProps.occurrence as Occurrence
    const change = { starts_at: info.event.start.toISOString(), ends_at: info.event.end.toISOString() }
    const result = item.event.recurring ? await supabase.from('calendar_occurrence_overrides').upsert({ event_id: item.event.id, occurrence_date: item.key, ...change }) : await supabase.from('calendar_events').update(change).eq('id', item.event.id)
    if (result.error) { info.revert(); setError('Não foi possível alterar: ' + result.error.message); return }
    await reload()
  }
  async function remove(item: Occurrence, endRoutine: boolean) {
    if (!supabase) return
    if (!window.confirm(endRoutine ? 'Encerrar esta rotina a partir desta ocorrência?' : 'Excluir este compromisso?')) return
    const previous = DateTime.fromISO(item.key).minus({ days: 1 }).toISODate()
    const result = endRoutine ? await supabase.from('calendar_events').update({ until_date: previous }).eq('id', item.event.id) : await supabase.from('calendar_events').delete().eq('id', item.event.id)
    if (result.error) { setError('Não foi possível alterar: ' + result.error.message); return }
    setSelected(null); await reload()
  }
  const pending = filtered.filter((item) => !item.done).sort((a, b) => a.start.localeCompare(b.start))
  return <section className="calendar-page"><header className="page-heading"><div><p className="eyebrow">Agenda única</p><h1>Agenda semanal</h1><p>Os compromissos são compartilhados entre as empresas. Horários são exibidos no seu fuso local.</p></div><button className="primary-action" onClick={() => { setStart(inputDate(new Date())); setEnd(inputDate(new Date(Date.now() + 3600000))); setDialog(true) }}>+ Compromisso</button></header>{error && <p className="calendar-error" role="alert">{error}</p>}<div className="calendar-filters"><label>Responsável <select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Todos</option>{owners.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label><label>Tipo <select value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">Todos</option><option value="routine">Rotina</option><option value="single">Único</option></select></label><label>Dia <input type="date" value={dayFilter} onChange={(e) => setDayFilter(e.target.value)} /></label></div><div className="calendar-grid"><FullCalendar plugins={[timeGridPlugin, interactionPlugin]} initialView="timeGridWeek" locale="pt-br" firstDay={0} allDaySlot={false} nowIndicator selectable selectMirror editable height="auto" slotMinTime="00:00:00" slotMaxTime="24:00:00" slotDuration="00:30:00" slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }} headerToolbar={{ left: 'prev,next today', center: 'title', right: 'timeGridWeek,timeGridDay' }} buttonText={{ today: 'Hoje', week: 'Semana', day: 'Dia' }} events={entries} datesSet={(arg) => { setRangeEnd(DateTime.fromJSDate(arg.end)); setVisibleDay(arg.startStr) }} select={(arg: DateSelectArg) => { setStart(inputDate(arg.start)); setEnd(inputDate(arg.end)); setDays([arg.start.getDay()]); setDialog(true) }} eventClick={(arg) => setSelected(arg.event.extendedProps.occurrence as Occurrence)} eventDrop={move} eventResize={move} /></div><section className="calendar-pending"><h2>Pendentes</h2><p>Exibindo pendências até o fim da semana selecionada, incluindo atrasadas.</p>{pending.length === 0 ? <p>Nenhum compromisso pendente.</p> : <ul>{pending.map((item) => <li key={`${item.event.id}:${item.key}`}><strong>{item.event.title}</strong><span>{DateTime.fromISO(item.start).toLocal().toFormat('dd/MM/yyyy HH:mm')} · {item.event.owner_name}</span>{item.event.owner_id === user?.id && <button onClick={() => void complete(item)}>Concluir</button>}</li>)}</ul>}</section>{dialog && <div className="quick-dialog-backdrop"><section className="quick-dialog" role="dialog" aria-modal="true" aria-labelledby="calendar-dialog-title"><header><div><h2 id="calendar-dialog-title">Novo compromisso</h2><p>Os horários seguem a localização deste dispositivo.</p></div><button className="dialog-close" onClick={() => setDialog(false)} aria-label="Fechar">×</button></header><form onSubmit={save} className="login-form">{!timezoneReady && <p>Consultando sua localização salva…</p>}{timezoneReady && !deviceTimezone && !savedTimezone && <label className="field">Não foi possível detectar sua localização. Escolha a cidade mais próxima:<select required value={timezone} onChange={(e) => setTimezone(e.target.value)}><option value="">Selecione uma cidade</option>{availableTimezones.map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}</select></label>}<label className="field">Título<input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label><div className="form-grid"><label className="field">Início<input required type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></label><label className="field">Fim<input required type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></label></div><label><input type="checkbox" checked={recurring} onChange={(e) => { setRecurring(e.target.checked); if (!days.length && start) setDays([new Date(start).getDay()]) }} /> Repetir semanalmente</label>{recurring && <fieldset><legend>Dias da semana</legend><div className="calendar-weekdays">{['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((label, i) => <label key={label}><input type="checkbox" checked={days.includes(i)} onChange={() => setDays((current) => current.includes(i) ? current.filter((d) => d !== i) : [...current, i])} /> {label}</label>)}</div></fieldset>}<label><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> Compartilhar com usuários aprovados</label><button className="primary-action" disabled={busy || !timezoneReady}>{busy ? 'Salvando…' : 'Salvar'}</button></form></section></div>}{selected && <div className="quick-dialog-backdrop"><section className="quick-dialog" role="dialog" aria-modal="true"><header><div><h2>{selected.event.title}</h2><p>{DateTime.fromISO(selected.start).toLocal().toFormat('dd/MM/yyyy HH:mm')} – {DateTime.fromISO(selected.end).toLocal().toFormat('dd/MM/yyyy HH:mm')}</p><p>{selected.event.shared ? 'Compartilhado' : 'Privado'} · {selected.event.owner_name} · {selected.event.recurring ? 'Rotina' : 'Único'}</p></div><button className="dialog-close" onClick={() => setSelected(null)} aria-label="Fechar">×</button></header>{selected.done ? <p>✓ Concluído</p> : selected.event.owner_id === user?.id && <button className="primary-action" onClick={() => void complete(selected)}>Concluir este dia</button>}{selected.event.owner_id === user?.id && <div className="form-actions">{selected.event.recurring ? <button className="secondary-action" onClick={() => void remove(selected, true)}>Encerrar rotina</button> : <button className="secondary-action" onClick={() => void remove(selected, false)}>Excluir</button>}</div>}</section></div>}<span hidden>{visibleDay}</span></section>
}
