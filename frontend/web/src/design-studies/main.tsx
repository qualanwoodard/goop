import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Wings from '../components/Wings/Wings';
import ChatComposer from '../features/chat/ChatComposer/ChatComposer';
import ThemeToggle from '../app/theme/ThemeToggle';
import useTheme from '../app/theme/useTheme';
import '../styles/theme.css';
import '../styles/global.css';
import './studies.css';

const directions = [
  { name: '01 · Open thread', detail: 'A continuous conversation. Typography and spacing provide structure; the response needs no card.' },
  { name: '02 · Reading sheet', detail: 'One exchange at a time, on a quiet surface. Open History to revisit a question by name.' },
  { name: '03 · Conversation outline', detail: 'A persistent outline beside the answer. More room for navigation in longer working sessions.' },
];
const prompts = ['How should we approach the launch?', 'What should we measure?', 'Turn that into a rollout plan.'];
function Answer({ index }: { index: number }) {
  if (index === 0) return <div className="study-prose"><h2>Start small. Learn deliberately.</h2><p>Introduce the product to a focused group before widening access. A clear first use case will teach us more than a broad launch.</p><h3>Three things to get right</h3><ol><li><strong>Define the audience.</strong> Choose people with a recurring need.</li><li><strong>Make the first outcome clear.</strong> Show what success looks like.</li><li><strong>Close the feedback loop.</strong> Talk to people after their first session.</li></ol><blockquote>Make the first experience useful enough to return to.</blockquote></div>;
  if (index === 1) return <div className="study-prose"><h2>Measure useful outcomes.</h2><p>Pair a small set of behavioral signals with direct feedback. <strong>Returning to finish real work</strong> is more useful than counting visits alone.</p><ul><li>Time to the first completed task</li><li>Return usage within one week</li><li>Common points of confusion</li></ul><p>Review the signals together. A single metric rarely tells the whole story.</p></div>;
  return <div className="study-prose"><h2>A measured path to launch</h2><p>Use three stages, each with a clear decision point. Keep the initial scope narrow and expand when the experience is consistently useful.</p><h3>1. Establish the baseline</h3><p>Invite a small group and watch them complete a real task. Capture <strong>where they succeed</strong>, where they hesitate, and what brings them back.</p><div className="study-table" tabIndex={0} role="region" aria-label="Rollout stages"><table><thead><tr><th>Stage</th><th>Focus</th><th>Decision point</th></tr></thead><tbody><tr><td>Private preview</td><td>Core workflow</td><td>People finish a task</td></tr><tr><td>Limited release</td><td>Repeat usage</td><td>People return naturally</td></tr><tr><td>Wider launch</td><td>Reliable delivery</td><td>Quality holds at scale</td></tr></tbody></table></div><h3>2. Make feedback actionable</h3><ul><li>Review the top sources of friction every week.</li><li>Assign an owner to each recurring issue.</li><li>Publish a short update on what changed.</li></ul><blockquote>Expand because the experience is ready, not because the calendar says so.</blockquote><h3>3. Keep the release reversible</h3><p>Use a simple configuration flag to control access:</p><pre><code>{'release:\n  audience: preview\n  rollout_percent: 10\n  feedback: enabled'}</code></pre><p>Document the criteria in the <a href="#rollout-note">release checklist</a> before expanding.</p><p id="rollout-note" className="study-footnote">Example content for comparing Markdown typography: headings, emphasis, lists, table, quote, link, and code.</p></div>;
}
function Study() {
  const [direction, setDirection] = useState(0);
  const [selected, setSelected] = useState(2);
  const [history, setHistory] = useState(false);
  const [notice, setNotice] = useState('');
  const { theme, toggleTheme } = useTheme();
  const outline = <nav className="study-outline" aria-label="Conversation outline"><span className="study-label">In this conversation</span>{prompts.map((prompt, i) => <button key={prompt} aria-current={selected === i ? 'true' : undefined} onClick={() => { setSelected(i); setHistory(false); document.getElementById(`exchange-${i}`)?.scrollIntoView({ block: 'start' }); }}><span>0{i + 1}</span>{prompt}</button>)}</nav>;
  return <main className="study" data-direction={direction}>
    <div className="study-toolbar"><span className="study-label">Design studies</span><div role="group" aria-label="Design direction">{directions.map((d, i) => <button key={d.name} aria-pressed={direction === i} onClick={() => { setDirection(i); setHistory(false); }}>{d.name}</button>)}</div><a className="study-prototype" href="/conversation-transitions.html">Transition studies ↗</a></div>
    <header className="study-header"><a className="study-home" href="/" aria-label="Goop home">goop<span> / </span></a><span className="study-title">Planning a thoughtful launch</span><div className="study-wings"><Wings state="idle" onSettled={() => {}} /></div><ThemeToggle theme={theme} onToggle={toggleTheme}/></header>
    <section className="study-workspace" aria-label="Conversation preview">
      {direction === 2 && outline}
      <div className="study-reading">
        {direction !== 2 && <div className="study-reading-tools"><span className="study-label">Launch strategy</span><button aria-expanded={history} onClick={() => setHistory(!history)}>{history ? 'Close history' : 'History · 3'}</button></div>}
        {history && <div className="study-history">{outline}</div>}
        <div className="study-scroll" key={direction === 0 ? 'thread' : `${direction}-${selected}`}>
          {(direction === 0 ? [0, 1, 2] : [selected]).map(i => <section className="study-exchange" key={i} id={`exchange-${i}`}><div className="study-question"><span className="study-label">You</span><p>{prompts[i]}</p></div><article className="study-answer"><span className="study-label">Goop</span><Answer index={i}/></article></section>)}
        </div>
      </div>
    </section>
    <footer className="study-footer"><div className="study-composer"><ChatComposer animatePlaceholder={false} placeholder="Continue the conversation…" onSubmit={() => { setNotice('This is a visual study. Your message has not been sent.'); return false; }}/></div><p role="status">{notice || directions[direction].detail}</p></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Study/>);
