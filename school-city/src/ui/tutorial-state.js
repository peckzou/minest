export const PLACE_SECONDS = 45;
export const PLACE_VISITS = 3;
export const UNDO_SECONDS = 20;
export const UNDO_PLACES = 4;
export function startTutorial(saved) {
    let step = 'place';
    let visits = 0;
    if (saved) {
        try {
            const v = JSON.parse(saved);
            if (v.step === 'done') step = 'done';
            visits = Math.max(0, Math.min(99, Number(v.visits) | 0));
        } catch  {
            step = 'done';
        }
    }
    if (visits >= PLACE_VISITS) step = 'done';
    return {
        step,
        visits,
        shownFor: 0,
        placedSince: 0,
        resting: false,
        shown: false
    };
}
export function saveTutorial(s) {
    return JSON.stringify({
        step: s.step === 'place' ? 'place' : 'done',
        visits: s.visits
    });
}
export const showing = (s)=>s.step !== 'done' && !s.resting;
export function stepTutorial(s, e) {
    if (s.step === 'done') return {
        state: s,
        news: null
    };
    switch(e.type){
        case 'placed':
            if (s.step === 'place') return {
                state: {
                    ...s,
                    step: 'undo',
                    shownFor: 0,
                    placedSince: 0,
                    resting: false,
                    shown: false
                },
                news: 'placed'
            };
            if (s.placedSince + 1 >= UNDO_PLACES) return {
                state: {
                    ...s,
                    step: 'done'
                },
                news: 'moved-on'
            };
            return {
                state: {
                    ...s,
                    placedSince: s.placedSince + 1
                },
                news: null
            };
        case 'undone':
            if (s.step !== 'undo') return {
                state: s,
                news: null
            };
            return {
                state: {
                    ...s,
                    step: 'done'
                },
                news: 'undone'
            };
        case 'tick':
            {
                if (!e.visible || s.resting) return {
                    state: s,
                    news: null
                };
                const first = !s.shown;
                const next = {
                    ...s,
                    shownFor: s.shownFor + e.dt,
                    shown: true
                };
                if (s.step === 'undo' && next.shownFor >= UNDO_SECONDS) return {
                    state: {
                        ...next,
                        step: 'done'
                    },
                    news: 'timed-out'
                };
                if (s.step === 'place' && next.shownFor >= PLACE_SECONDS) {
                    const visits = s.visits + 1;
                    if (visits >= PLACE_VISITS) return {
                        state: {
                            ...next,
                            visits,
                            step: 'done'
                        },
                        news: 'timed-out'
                    };
                    return {
                        state: {
                            ...next,
                            visits,
                            resting: true
                        },
                        news: 'rested'
                    };
                }
                return {
                    state: next,
                    news: first ? 'shown' : null
                };
            }
    }
}
