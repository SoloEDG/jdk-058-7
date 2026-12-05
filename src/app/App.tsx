import { useState } from 'react';
import { Compass, Route as RouteIcon, Waves } from 'lucide-react';
import { Workspace } from './Workspace';
import { InterceptView } from '../features/intercept/ui/InterceptView';

type Mode = 'dive' | 'intercept';

export function App() {
  const [mode, setMode] = useState<Mode>('intercept');
  return <>
    <nav className="mode-nav" aria-label="任务选择">
      <span className="mode-brand"><Waves size={16}/> 北沟调查航次</span>
      <button type="button" aria-pressed={mode === 'intercept'} onClick={() => setMode('intercept')}>
        <RouteIcon size={15}/> 分叉水道截取
      </button>
      <button type="button" aria-pressed={mode === 'dive'} onClick={() => setMode('dive')}>
        <Compass size={15}/> 热泉潜航探测
      </button>
    </nav>
    {mode === 'intercept' ? <InterceptView/> : <Workspace/>}
  </>;
}
