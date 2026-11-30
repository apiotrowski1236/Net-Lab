import { setHints } from '../store/profile';
import { Toggle } from './tools/parts';

/**
 * The step-by-step hints switch, above the step (and in the guide's top bar).
 * On, the default, shows what to click and in what order, and each goal's
 * Hint. Off shows each step's objective instead, for students who want to
 * work out the how themselves, and goals may read as outcomes. The checks and questions don't change.
 */
export function HintSwitch({ on }: { on: boolean }) {
  return (
    <div class="hint-switch">
      <Toggle on={on} onChange={setHints} label="Step-by-step hints" />
      <span class="muted small">{on ? 'Shows what to click, in order.' : 'Shows only the objective. You work out how.'}</span>
    </div>
  );
}
