import { useMemo, useState } from 'react';
import { defaultIntercept } from './config';
import { planLabel } from './log';
import { simulate } from './simulate';
import type { InterceptConfig } from './types';
import type { LogEntry } from './log';

export function useIntercept() {
  const [config, setConfig] = useState<InterceptConfig>(defaultIntercept);
  const [pending, setPending] = useState<InterceptConfig>(defaultIntercept);
  const [log, setLog] = useState<LogEntry[]>([]);
  const append = (config: InterceptConfig, note: string) =>
    setLog(prev => [{ at: new Date().toISOString(), plan: planLabel(config), note }, ...prev].slice(0, 40));
  const result = useMemo(() => simulate(config), [config]);
  const dirty = useMemo(() => JSON.stringify(config) !== JSON.stringify(pending), [config, pending]);

  const update = <K extends keyof InterceptConfig>(key: K, value: InterceptConfig[K]) =>
    setPending(prev => ({ ...prev, [key]: value }));
  const updateWindow = (station: 'a' | 'b', key: keyof InterceptConfig['a'], value: number) =>
    setPending(prev => ({ ...prev, [station]: { ...prev[station], [key]: value } }));

  /** 从对比表选中一组计划：同时覆盖已应用与待应用的配置。 */
  const select = (next: InterceptConfig) => { setConfig(next); setPending(next); append(next, '从对比表载入计划'); };

  return {
    config, pending, result, dirty,
    update, updateWindow, select, log,
    apply: () => { setConfig(pending); append(pending, '应用截取计划'); },
    reset: () => { const next = defaultIntercept(); setPending(next); setConfig(next); setLog([]); },
  };
}
