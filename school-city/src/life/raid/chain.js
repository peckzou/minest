import { phrase } from '../../core/phrase.js';
import { scenesOf } from '../town/scenes.js';
import { raidsOf } from './raids.js';
export function raidChain() {
    const chain = {
        id: 'raid',
        sync (board) {
            if (!board.stage) return;
            const raids = raidsOf(board.stage);
            raids.board = board;
            for (const raid of raids.list)if (!raid.ended) for (const p of raid.piles)board.store(p.key, p.spots);
        },
        offer (p, _time, board) {
            if (!p.raider || !board.stage) return null;
            for (const raid of raidsOf(board.stage).list){
                if (raid.ended || !raid.raiders.some((r)=>r.person === p)) continue;
                return raid.offer(p, board, chain);
            }
            return null;
        },
        keeps: (_load)=>true,
        step (dt, time, board) {
            if (!board.stage) return;
            const raids = raidsOf(board.stage);
            raids.board = board;
            const live = raids.list.filter((r)=>!r.ended);
            if (live.length > 0 && !raids.scene) {
                const first = live[0];
                raids.scene = scenesOf(board).begin({
                    kind: 'raid',
                    title: first.kind === 'boats' ? phrase('Raiders off the coast! Boats are coming in.') : phrase('Raiders off the coast!'),
                    big: true,
                    focus: ()=>(raids.list.find((r)=>!r.ended) ?? first).focus(),
                    noteworthy: ()=>true,
                    gathering: ()=>raids.list.some((r)=>!r.ended && r.beat !== 'done'),
                    urgent: true
                });
            }
            for (const raid of live)raid.stepLand(dt, board, time, chain.id, chain);
        }
    };
    return chain;
}
