let ac = null;
let holders = 0;
export function holdAudio() {
    if (!ac || ac.state === 'closed') ac = new AudioContext();
    holders++;
    return ac;
}
export function releaseAudio() {
    if (holders === 0) return;
    holders--;
    if (holders === 0 && ac) {
        void ac.close();
        ac = null;
    }
}
