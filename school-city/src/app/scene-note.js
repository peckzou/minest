import { scenesOnStage } from '../life/town/scenes.js';
import { t } from '../i18n/index.js';
import { SCENES } from '../style/scenes.js';
export const NOTED = new Set([
    'raid',
    'wedding',
    'launch'
]);
export function sceneNote(ui, now = ()=>performance.now() / 1000) {
    const seen = new Set();
    let showing = null;
    let close = null;
    let last = -Infinity;
    return {
        update (stage) {
            const scenes = scenesOnStage(stage);
            const on = scenes?.on ?? [];
            if (showing && !on.includes(showing)) {
                close?.();
                close = null;
                showing = null;
            }
            const urgent = on.find((s)=>s.urgent && NOTED.has(s.kind) && !seen.has(s.n) && s.title && s.noteworthy());
            if (urgent && showing && !showing.urgent) {
                close?.();
                close = null;
                showing = null;
            }
            if (showing || !scenes) return;
            for (const s of urgent ? [
                urgent
            ] : on){
                if (!NOTED.has(s.kind)) continue;
                if (seen.has(s.n) || !s.title || !s.noteworthy()) continue;
                seen.add(s.n);
                if (!s.urgent && now() - last < SCENES.noteGap) continue;
                last = now();
                showing = s;
                close = ui.feedback.banner(s.title, [
                    {
                        label: t('Watch'),
                        primary: true,
                        run: ()=>{
                            close = null;
                            showing = null;
                            const f = s.focus();
                            if (f) ui.glideTo([
                                f.x,
                                f.y + 0.3,
                                f.z
                            ], 5);
                        }
                    },
                    {
                        label: t('Not now'),
                        run: ()=>void (close = null, showing = null)
                    }
                ]);
                break;
            }
        },
        dispose () {
            close?.();
            close = null;
        }
    };
}
