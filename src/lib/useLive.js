import { useCallback, useEffect, useState } from 'react'
import { store } from './store/index.js'

// Runs fn now and again whenever the store changes.
export function useLive(fn, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null })
  const [tick, setTick] = useState(0)

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null }))
    setTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let alive = true
    const run = () =>
      fn()
        .then((data) => alive && setState({ data, error: null }))
        .catch((e) => alive && setState((s) => ({ ...s, error: e.message || 'Could not load data.' })))
    run()
    const off = store.subscribe(run)
    return () => { alive = false; off() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return { ...state, reload }
}
