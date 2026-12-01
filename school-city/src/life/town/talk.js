import { rand } from '../../core/rand.js';
import { WARES } from '../../parts/people/talk-art.js';
import { TALK } from '../../style/town-life.js';
const byBoard = new WeakMap();
const byStage = new WeakMap();
export function talksOf(board) {
    let t = byBoard.get(board);
    if (!t) {
        t = {
            list: [],
            sold: new Map(),
            next: 1,
            now: board.now
        };
        byBoard.set(board, t);
        if (board.stage) byStage.set(board.stage, t);
    }
    return t;
}
export function talksOnStage(stage) {
    return byStage.get(stage) ?? null;
}
export function pictureOf(item) {
    switch(item){
        case 'fishes':
        case 'fish':
            return 'fish';
        case 'loaf':
        case 'tray':
            return 'loaf';
        case 'apple':
        case 'apples':
        case 'basket':
            return 'apple';
        case 'cheese':
        case 'crate':
            return 'cheese';
        case 'jug':
        case 'barrel':
            return 'jug';
        case 'bouquet':
        case 'petals':
            return 'flower';
        case 'cloth':
            return 'cloth';
        default:
            return null;
    }
}
export function wantsIn(board, store) {
    if (!store) return [];
    const out = [];
    for (const it of store.items){
        if (!it || out.some((w)=>w.item === it)) continue;
        const pic = pictureOf(it);
        if (pic) out.push({
            item: it,
            pic
        });
    }
    void board;
    return out;
}
export function middleOf(store) {
    if (store.spots.length === 0) return null;
    let x = 0, y = 0, z = 0;
    for (const s of store.spots){
        x += s.x;
        y += s.y;
        z += s.z;
    }
    const n = store.spots.length;
    return {
        x: x / n,
        y: y / n,
        z: z / n
    };
}
function sellerAt(board, buyer, at) {
    const talks = talksOf(board);
    let best = null;
    let bestD = 1.05;
    for (const q of board.crowd.people){
        if (q === buyer || q.child || !q.visible || q.mode !== 'linger' || Math.abs(q.y - buyer.y) > 0.5) continue;
        const tag = q.goal?.errand?.tag ?? '';
        if (tag.endsWith(':buy') || tag.endsWith(':browse') || talks.list.some((t)=>t.buyer === q && t.state !== 'off' && t.state !== 'done')) continue;
        const d = Math.hypot(q.x - at.x, q.z - at.z);
        if (d < bestD) {
            bestD = d;
            best = q;
        }
    }
    return best;
}
export function converse(board, buyer, plan, counter, want, others, home, tag) {
    const talks = talksOf(board);
    const r = (what)=>rand(buyer.seed, tag, 'talk', buyer.trips, what);
    const B = TALK.bubble;
    const has = (w)=>!counter.store || board.count(counter.store, w.item) > 0;
    const beats = [];
    const say = (who, pic, at, len = B)=>void beats.push({
            who,
            pic,
            at,
            until: at + len
        });
    let t = 0;
    let take = want;
    let outcome = 'sold';
    if (!has(want)) {
        say('buyer', want.pic, 0);
        say('seller', 'empty', B);
        t = 2 * B;
        take = others().find((w)=>w.item !== want.item && has(w)) ?? null;
        outcome = take ? 'switched' : 'none';
    } else if (r('out') < 1 / Math.max(1, TALK.soldOut)) {
        const here = new Set([
            want.pic,
            ...others().map((w)=>w.pic)
        ]);
        const away = WARES.filter((p)=>!here.has(p));
        if (away.length > 0) {
            say('buyer', away[Math.floor(r('what') * away.length)], 0);
            say('seller', 'empty', B);
            t = 2 * B;
        }
    }
    let coinAt = NaN, handAt = NaN;
    if (take) {
        say('buyer', take.pic, t);
        t += B;
        if (r('haggle') < 1 / Math.max(1, TALK.haggleEvery)) {
            const q = TALK.haggle / 4;
            say('buyer', 'coin', t, q);
            say('seller', 'coins', t + q, q);
            say('buyer', 'haggle', t + 2 * q, q);
            say('seller', 'handshake', t + 3 * q, q);
            t += TALK.haggle;
        }
        say('seller', 'coin', t);
        coinAt = t + 0.1;
        handAt = coinAt + TALK.coinFlight + 0.05;
        t += B;
        if (r('heart') < 1 / Math.max(1, TALK.heartEvery)) say('buyer', 'heart', t - 0.15, 1.25);
    } else t += 0.4;
    const give = take ? take.give ?? take.item : null;
    if (home) home.load = give;
    if (buyer.goal) buyer.goal.linger = t;
    const talk = {
        id: talks.next++,
        buyer,
        seller: sellerAt(board, buyer, counter.at),
        counter: counter.at,
        start: board.now,
        end: t,
        beats,
        coinAt,
        handAt,
        item: take?.item ?? null,
        give,
        state: take ? 'talk' : 'done',
        outcome,
        store: counter.store,
        plan,
        home
    };
    talks.list.push(talk);
    return take !== null;
}
export function beatNow(talk, now, who) {
    const s = now - talk.start;
    for (const b of talk.beats)if (b.who === who && s >= b.at && s < b.until) return b;
    return null;
}
export function stepTalks(board) {
    const talks = byBoard.get(board);
    if (!talks) return;
    const now = talks.now = board.now;
    if (talks.list.length === 0) return;
    for (const talk of talks.list){
        const s = now - talk.start;
        const b = talk.buyer;
        if (talk.state === 'talk' || talk.state === 'flying') {
            if (board.plans.get(b) !== talk.plan || b.mode === 'gone') {
                if (talk.state === 'flying' && talk.store && talk.item) board.put(talk.store, talk.item);
                talk.state = 'off';
                continue;
            }
            if (talk.state === 'talk' && s >= talk.handAt) {
                if (talk.store && talk.item && !board.take(talk.store, talk.item)) {
                    if (talk.home) talk.home.load = null;
                    talk.state = 'done';
                } else talk.state = 'flying';
            }
            if (talk.state === 'flying' && s >= talk.handAt + TALK.handFlight) {
                b.load = talk.give;
                if (talk.give) talks.sold.set(talk.give, (talks.sold.get(talk.give) ?? 0) + 1);
                talk.state = 'done';
            }
        }
        if (talk.state === 'off' || s > talk.end) continue;
        const mine = beatNow(talk, now, 'buyer');
        const theirs = beatNow(talk, now, 'seller');
        if (b.mode === 'linger' && b.react === null && b.visible) b.react = mine?.pic === 'handshake' || theirs?.pic === 'handshake' ? 'shake' : mine ? 'chat' : null;
        const q = talk.seller;
        if (q && q.mode === 'linger' && q.react === null && q.visible) {
            const handing = Number.isFinite(talk.handAt) && s >= talk.handAt - 0.2 && s < talk.handAt + TALK.handFlight;
            q.react = theirs?.pic === 'handshake' || mine?.pic === 'handshake' ? 'shake' : handing ? 'tend' : theirs ? 'chat' : null;
        }
    }
    for(let i = talks.list.length - 1; i >= 0; i--){
        const t = talks.list[i];
        if (t.state === 'off' || t.state === 'done' && now - t.start > t.end + 1.5) talks.list.splice(i, 1);
    }
}
export function inFlight(board) {
    return (byBoard.get(board)?.list ?? []).filter((t)=>t.state === 'flying' && t.item).map((t)=>t.item);
}
