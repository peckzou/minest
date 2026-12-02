export const PLAY_AT_ONCE = {
    desktop: 8,
    phone: 5
};
export const IN_VIEW = 0.6;
const NEAR_PX = 240;
export function choosePlaying(seen, cap, open) {
    if (!open || cap <= 0) return [];
    return [
        ...seen
    ].filter((s)=>s.ratio >= IN_VIEW).sort((a, b)=>a.top - b.top).slice(0, cap).map((s)=>s.id);
}
export function clipUrls(id, base = "./") {
    return {
        webm: `${base}guide/clips/${id}.webm`,
        mp4: `${base}guide/clips/${id}.mp4`
    };
}
export function createClipPlayer(scroller, opts) {
    const clips = new Map();
    const byShot = new Map();
    let open = false;
    let due = 0;
    const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    const makeVideo = (c)=>{
        if (c.video || c.failed) return;
        const { webm, mp4 } = clipUrls(c.id);
        const v = document.createElement('video');
        v.className = 'lc-guide-clip';
        v.muted = true;
        v.defaultMuted = true;
        v.loop = true;
        v.playsInline = true;
        v.preload = 'none';
        v.disablePictureInPicture = true;
        v.setAttribute('muted', '');
        v.setAttribute('playsinline', '');
        v.setAttribute('aria-hidden', 'true');
        v.setAttribute('tabindex', '-1');
        v.width = 180;
        v.height = 135;
        if (c.still.currentSrc || c.still.src) v.poster = c.still.currentSrc || c.still.src;
        for (const [src, type] of [
            [
                webm,
                'video/webm; codecs="vp9"'
            ],
            [
                mp4,
                'video/mp4'
            ]
        ]){
            const s = document.createElement('source');
            s.src = src;
            s.type = type;
            v.append(s);
        }
        v.addEventListener('playing', ()=>c.shot.toggleAttribute('data-clip', true));
        v.addEventListener('pause', ()=>c.shot.toggleAttribute('data-clip', false));
        const fail = ()=>{
            c.failed = true;
            c.shot.toggleAttribute('data-clip', false);
            v.remove();
            c.video = null;
            schedule();
        };
        v.addEventListener('error', fail);
        v.lastElementChild?.addEventListener('error', fail);
        c.video = v;
        c.shot.append(v);
    };
    const update = ()=>{
        due = 0;
        const live = open && !reduced?.matches && document.visibilityState !== 'hidden';
        const seen = [];
        for (const c of clips.values())if (c.video && !c.failed) seen.push({
            id: c.id,
            top: c.shot.offsetTop,
            ratio: c.ratio
        });
        const play = new Set(choosePlaying(seen, opts.phone() ? PLAY_AT_ONCE.phone : PLAY_AT_ONCE.desktop, live));
        for (const c of clips.values()){
            const v = c.video;
            if (!v) continue;
            if (play.has(c.id)) {
                if (v.paused) void v.play().catch(()=>c.shot.toggleAttribute('data-clip', false));
            } else if (!v.paused) v.pause();
        }
    };
    const schedule = ()=>{
        if (due) return;
        due = requestAnimationFrame(update);
    };
    const near = new IntersectionObserver((entries)=>{
        for (const e of entries){
            const c = byShot.get(e.target);
            if (c && e.isIntersecting && open) makeVideo(c);
        }
        schedule();
    }, {
        root: scroller,
        rootMargin: `${NEAR_PX}px 0px`
    });
    const inView = new IntersectionObserver((entries)=>{
        for (const e of entries){
            const c = byShot.get(e.target);
            if (c) c.ratio = e.isIntersecting ? e.intersectionRatio : 0;
        }
        schedule();
    }, {
        root: scroller,
        threshold: [
            0,
            0.3,
            IN_VIEW,
            0.9,
            1
        ]
    });
    const visibility = ()=>schedule();
    document.addEventListener('visibilitychange', visibility);
    reduced?.addEventListener?.('change', visibility);
    return {
        add (id, shot, still) {
            const c = {
                id,
                shot,
                still,
                video: null,
                ratio: 0,
                failed: false
            };
            clips.set(id, c);
            byShot.set(shot, c);
            near.observe(shot);
            inView.observe(shot);
        },
        setOpen (next) {
            open = next;
            if (!open) {
                if (due) cancelAnimationFrame(due);
                update();
                return;
            }
            for (const c of clips.values()){
                near.unobserve(c.shot);
                near.observe(c.shot);
            }
            schedule();
        },
        playing: ()=>[
                ...clips.values()
            ].filter((c)=>c.video && !c.video.paused).map((c)=>c.id),
        dispose () {
            if (due) cancelAnimationFrame(due);
            near.disconnect();
            inView.disconnect();
            document.removeEventListener('visibilitychange', visibility);
            reduced?.removeEventListener?.('change', visibility);
            for (const c of clips.values()){
                c.video?.pause();
                c.video?.remove();
            }
            clips.clear();
        }
    };
}
