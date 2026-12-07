import { TopBar } from './TopBar';
import { Dock, RollButton, ThrowButton } from './Dock';

export interface UIActions { photo(): void; mute(): void; rollDown(): void; rollUp(): void; throwBall(): void }

/** All of the screen UI that isn't pinned to the 3D scene. Mounted once into #app by ui.ts initUI. */
export function App({ actions }: { actions: UIActions }) {
  return (
    <>
      <TopBar photo={actions.photo} mute={actions.mute} />
      <Dock />
      <ThrowButton fire={actions.throwBall} />
      <RollButton down={actions.rollDown} up={actions.rollUp} />
    </>
  );
}
