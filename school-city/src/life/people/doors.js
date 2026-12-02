import { DOORS } from '../../style/animation.js';
export function createDoors() {
    const states = new Map();
    let settling = true;
    const get = (key)=>{
        let s = states.get(key);
        if (!s) {
            s = {
                open: 0,
                hold: 0,
                claimed: false,
                goingIn: 0,
                comingOut: 0,
                standing: false,
                wantStanding: false,
                delay: 0
            };
            states.set(key, s);
        }
        return s;
    };
    const inNow = new Map();
    const outNow = new Map();
    return {
        states,
        open: (key)=>states.get(key)?.open ?? 0,
        ready: (key)=>(states.get(key)?.open ?? 0) >= 1,
        claim (key) {
            const s = get(key);
            s.claimed = true;
            if (settling) s.open = 1;
        },
        passing (key, inward) {
            const m = inward ? inNow : outNow;
            m.set(key, (m.get(key) ?? 0) + 1);
        },
        goingIn: (key)=>states.get(key)?.goingIn ?? 0,
        comingOut: (key)=>states.get(key)?.comingOut ?? 0,
        stand (key, want, delay) {
            const s = get(key);
            if (settling && s.open === 0 && !s.claimed) {
                s.standing = s.wantStanding = want;
                s.open = want ? 1 : 0;
                return;
            }
            if (want !== s.wantStanding) {
                s.wantStanding = want;
                s.delay = delay;
            }
        },
        settle () {
            settling = true;
        },
        step (dt) {
            settling = false;
            for (const [key, s] of states){
                s.goingIn = inNow.get(key) ?? 0;
                s.comingOut = outNow.get(key) ?? 0;
                if (s.wantStanding !== s.standing) {
                    s.delay -= dt;
                    if (s.delay <= 0) s.standing = s.wantStanding;
                }
                if (s.claimed) s.hold = DOORS.linger;
                else if (s.hold > 0) s.hold = Math.max(0, s.hold - dt);
                const want = s.claimed || s.hold > 0 || s.standing;
                s.open = want ? Math.min(1, s.open + dt / DOORS.openTime) : Math.max(0, s.open - dt / DOORS.shutTime);
                s.claimed = false;
            }
            inNow.clear();
            outNow.clear();
        }
    };
}
