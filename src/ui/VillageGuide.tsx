import { useEffect, useRef, useState } from 'preact/hooks';
import { moveGuide, closeGuideCards } from '../guide';
import { villageGuide, narrow, coarse } from './signals';
import { makeMotion } from './guide-motion';
import { Icon } from './Icon';

/** `scene` picks the picture (guide-motion.ts). web = keyboard and mouse, touch = fingers (Figma onBoarding). */
interface Card {
	scene: number;
	web: Copy;
	touch: Copy;
}
interface Copy {
	title: string;
	body: string[];
	keys: string[];
}

const CARDS: Card[] = [
	{
		scene: 0,
		web: {
			title: '마을을 탐험해 볼 수 있어!',
			body: ['가고 싶은 쪽의 방향키를 눌러 눈밭을 걸어 봐'],
			keys: ['←', '↑', '↓', '→'],
		},
		touch: {
			title: '마을을 탐험해 볼 수 있어!',
			body: ['빈 눈밭을 가고 싶은 쪽으로 드래그해 봐'],
			keys: ['드래그'],
		},
	},
	{
		scene: 1,
		web: {
			title: '눈을 굴려 눈사람을 만들 수 있어!',
			body: [
				'Q를 누른 채 방향키로 걸으면 눈덩이가 커져',
				'눈덩이를 드래그하면 눈사람을 쌓을 수 있어',
			],
			keys: ['Q', '+', '방향키'],
		},
		touch: {
			title: '눈으로 눈사람을 만들 수 있어!',
			body: [
				'굴리기 버튼을 누른 채 다른 손으로 눈밭을 드래그해',
				'눈덩이를 드래그하면 눈사람을 쌓을 수 있어',
			],
			keys: ['굴리기', '+', '드래그'],
		},
	},
	{
		scene: 2,
		web: {
			title: '내 눈사람을 꾸며 봐',
			body: [
				'꾸미기를 열고 마음에 드는 장식을 골라 꾸말 수 있어',
				'나만의 눈사람을 완성해줘!',
			],
			keys: ['꾸미기', '›', '모자'],
		},
		touch: {
			title: '내 눈사람을 꾸며 봐',
			body: [
				'꾸미기를 열고 마음에 드는 장식을 골라 꾸말 수 있어',
				'나만의 눈사람을 완성해줘!',
			],
			keys: ['꾸미기', '›', '모자'],
		},
	},
	{
		scene: 3,
		web: {
			title: '눈사람에 카드를 남길 수 있어',
			body: [
				'내 눈사람 옆에서 E를 눌러 카드를 만들 수 있어',
				'눈사람 이름과 전하고 싶은 말을 남겨줘',
			],
			keys: ['E'],
		},
		touch: {
			title: '눈사람에 카드를 쓸 수 있어',
			body: [
				'꾸미기를 끄고 내 눈사람을 눌러 카드를 만들 수 있어',
				'눈사람 이름과 전하고 싶은 말을 남겨줘',
			],
			keys: ['내 눈사람 탭'],
		},
	},
	{
		scene: 4,
		web: {
			title: '숨겨진 이웃의 메시지를 찾아봐',
			body: [
				'이름 옆에 노란 불빛이 보여?',
				'가까이 다가가면 숨겨진 메시지를 볼 수 있어',
			],
			keys: [],
		},
		touch: {
			title: '숨겨진 이웃의 메시지를 찾아봐',
			body: [
				'이름 옆에 노란 불빛이 보여?',
				'가까이 다가가면 숨겨진 메시지를 볼 수 있어',
			],
			keys: [],
		},
	},
];
/** someone only looking around can walk and read messages, nothing else */
export const guideCards = (viewer: boolean) =>
	viewer ? [CARDS[0], CARDS[4]] : CARDS;

const LOOP = 4900; // ms, one demonstration
const STILL = 0.84; // the finished moment, shown instead of motion when motion is reduced

/** the moving picture and the key chips under it */
function Stage({
	scene,
	finger,
	keys,
}: {
	scene: number;
	finger: boolean;
	keys: string[];
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	// card 2 shows two moves in turn: rolling the ball, then dragging the small one on top
	const [stacking, setStacking] = useState(false);
	useEffect(() => {
		const paint = makeMotion(canvas.current!),
			reduce = matchMedia('(prefers-reduced-motion: reduce)');
		let frame = 0,
			start = 0,
			last = 0;
		const draw = (now: number) => {
			start ||= now;
			const t = reduce.matches ? STILL : ((now - start) % LOOP) / LOOP;
			// ~28 fps is plenty for these; reduced motion still repaints so the grain shows once it has loaded
			if (now - last > 35) {
				last = now;
				paint(scene, t, finger);
				setStacking(scene === 1 && !reduce.matches && t >= 0.54);
			}
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [scene, finger]);
	const shown = stacking ? ['눈덩이 드래그'] : keys;
	return (
		<div class='vg-stage' aria-hidden='true'>
			<canvas ref={canvas} width={960} height={440} />
			{shown.length > 0 && (
				<div class='vg-keys'>
					{shown.map((k) =>
						k === '+' || k === '›' ? <span>{k}</span> : <kbd>{k}</kbd>,
					)}
				</div>
			)}
		</div>
	);
}

export function VillageGuide() {
	const g = villageGuide.value;
	const dialog = useRef<HTMLDivElement>(null);
	const down = useRef<[number, number] | null>(null);
	const cards = g && guideCards(g.viewer);
	const last = !!cards && g!.step === cards.length - 1;
	// the keyboard stays in the dialog (not on a button: that would ring it on arrival), also when the focused button goes away
	useEffect(() => {
		if (g && !dialog.current!.contains(document.activeElement))
			dialog.current!.focus({ preventScroll: true });
	}, [!!g, g?.step]);
	if (!g || !cards) return null;

	const finger = narrow.value || coarse.value,
		card = cards[g.step],
		copy = finger ? card.touch : card.web;
	return (
		<div id='village-guide'>
			<div class='sv-scrim' />
			<div
				ref={dialog}
				tabIndex={-1}
				class='sv-glass sv-card vg'
				role='dialog'
				aria-modal='true'
				aria-label='마을 안내'
				data-step={g.step + 1}
				onPointerDown={(e) => {
					if (!e.isPrimary || (e.target as HTMLElement).closest('button'))
						return;
					down.current = [e.clientX, e.clientY];
					e.currentTarget.setPointerCapture(e.pointerId);
				}}
				onPointerCancel={() => {
					down.current = null;
				}}
				onPointerUp={(e) => {
					const from = down.current;
					down.current = null;
					if (!from) return;
					const dx = e.clientX - from[0],
						dy = e.clientY - from[1];
					if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3)
						moveGuide(dx < 0 ? 1 : -1);
				}}
			>
				<div class='vg-handle' aria-hidden='true' />
				<header class='vg-head'>
					<span class='vg-name'>마을 안내</span>
					<span class='vg-count'>
						{g.step + 1} / {cards.length}
					</span>
					{!last && (
						<button class='vg-skip' type='button' onClick={closeGuideCards}>
							건너뛰기
						</button>
					)}
				</header>
				<Stage
					key={card.scene}
					scene={card.scene}
					finger={finger}
					keys={copy.keys}
				/>
				<div
					class='vg-copy'
					aria-live='polite'
					aria-atomic='true'
				>
					<h2>{copy.title}</h2>
					<p>
						{copy.body.map((line, i) => (
							<>
								{i > 0 && <br />}
								{line}
							</>
						))}
					</p>
				</div>
				<footer class='vg-foot'>
					{last ? (
						<button
							class='sv-button vg-done'
							type='button'
							onClick={closeGuideCards}
						>
							마을 둘러보기
						</button>
					) : (
						<div class='vg-dots' aria-hidden='true'>
							{cards.map((_, i) => (
								<i class={i === g.step ? 'on' : ''} />
							))}
						</div>
					)}
				</footer>
				{g.step > 0 && (
					<button
						class='vg-nav vg-prev'
						type='button'
						aria-label='이전 장'
						onClick={() => moveGuide(-1)}
					>
						<Icon name='chevron-left' />
					</button>
				)}
				{!last && (
					<button
						class='vg-nav vg-next'
						type='button'
						aria-label='다음 장'
						onClick={() => moveGuide(1)}
					>
						<Icon name='chevron-right' />
					</button>
				)}
			</div>
		</div>
	);
}
