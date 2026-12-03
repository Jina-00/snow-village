import type * as THREE from 'three';

export type Kind = 'ball' | 'stone' | 'stick' | 'carrot' | 'button' | 'hat' | 'bucket' | 'scarf';
export type DecoKind = Exclude<Kind, 'ball'>;
/** 'none' = the default: walk, drag my snowballs to move or stack them, click my snowman for its card */
export type Tool = 'none' | 'deco' | 'erase';

export interface ItemData {
  kind: Kind;
  x: number; y: number; z: number;
  r?: number; a?: number;            // ball radius, initial spin
  on?: string | null;                // id of the ball this sits on / is attached to
  nx?: number; ny?: number; nz?: number; // decoration surface normal
  s?: number; v?: number; c?: number; // decoration size, variation, colour index
  name?: string; msg?: string;       // snowman name and hidden message (on its bottom ball)
  t?: number; by?: string;
}
export interface Item { d: ItemData; obj: THREE.Object3D }

/* Minimal shapes of the window.claude runtime namespaces this page uses. */
export interface Snapshot { docChanges(): { type: 'added' | 'modified' | 'removed'; doc: { id: string; data(): any } }[] }
export interface DocRef { set(d: object): Promise<void>; delete(): Promise<void> }
export interface Db { collection(name: string): { doc(id: string): DocRef; onSnapshot(fn: (s: Snapshot) => void, err?: (e: unknown) => void): () => void } }
export interface Peer { peer: string; isMe: boolean; sameTab?: boolean; presence?: Record<string, any> }
export interface Room {
  presence(patch: Record<string, unknown>): Promise<void>;
  onPeers(fn: (ch: { peers: readonly Peer[]; joined: readonly Peer[] }) => void, err?: () => void): void;
  onConnection(fn: () => void): void;
  connected(): boolean;
}
export interface User { id(): Promise<string>; profiles(ids: string[]): Promise<Record<string, { name?: string }>> }
export interface Downloads { save(r: { filename: string; data: Blob | string }): Promise<unknown> }
declare global { interface Window { claude?: { use(name: string): Promise<any> } } }

export const COLORS = ['#ff8a65', '#7ad3ff', '#ffd166', '#b39dff', '#7ee0a8', '#ff8fc7', '#9be7ff', '#ffab91'];
/** decoration colours, same order and values as the swatches (--deco-red/cobalt/pine/mustard in src/ds/tokens.css) */
export const DECO_COLORS = [0xc9545a, 0x3d5fc4, 0x3b8463, 0xd4a94a];

export const state = {
  tool: 'none' as Tool,
  deco: 'stone' as DecoKind,
  color: 0,
  items: new Map<string, Item>(),
  db: null as Db | null,
  room: null as Room | null,
  user: null as User | null,
  uid: null as string | null,
  myColor: COLORS[Math.floor(Math.random() * COLORS.length)],
};
