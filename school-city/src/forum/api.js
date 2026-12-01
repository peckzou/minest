import { say, t } from '../i18n/index.js';
import { FORUM_KEY, FORUM_TIMEOUT_MS, readIdentity } from '../ui/forum-button.js';
export class ForumError extends Error {
    status;
    line;
    constructor(status, line){
        super(line || 'unreachable');
        this.status = status;
        this.line = line;
    }
    get unreachable() {
        return this.status === 0 || !this.line;
    }
    get text() {
        return this.unreachable ? t("Global Village can't be reached right now.") : say(this.line);
    }
}
export function serverLines() {
    return [
        t("That request wasn't understood."),
        t('Not found.'),
        t('That town is gone.'),
        t('That comment is gone.'),
        t("This browser's Global Village identity wasn't recognised."),
        t("That isn't yours."),
        t("You can't post, comment or like in Global Village."),
        t('Slow down a little. Try again in a few minutes.'),
        t('That is too big to send.'),
        t('This town is too big to post.'),
        t("This town can't be opened by Little City."),
        t('Build something first.'),
        t('The picture must be a JPEG of at most 640 × 400 and 300 KB.'),
        t('A caption is at most 140 characters.'),
        t('Pick a name first.'),
        t('A name is 1 to 20 characters.'),
        t('A comment is 1 to 280 characters.'),
        t('Something went wrong on the server. Try again later.')
    ];
}
export const WHO_ARE_YOU = "This browser's Global Village identity wasn't recognised.";
export function codePoints(s) {
    let n = 0;
    for (const _ of s)n++;
    return n;
}
export function clip(s, max) {
    if (s.length <= max) return s;
    let out = '';
    let n = 0;
    for (const ch of s){
        if (n++ >= max) break;
        out += ch;
    }
    return out;
}
export const LIMITS = {
    caption: 140,
    name: 20,
    comment: 280,
    code: 200_000,
    thumbBytes: 40 * 1024
};
const num = (v)=>typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0;
const str = (v)=>typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v);
export function toTime(v) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string') {
        const n = Number(v);
        if (v.trim() !== '' && Number.isFinite(n)) return toTime(n);
        const d = Date.parse(v);
        if (Number.isFinite(d)) return d;
    }
    return Date.now();
}
export function readPost(raw) {
    const p = raw ?? {};
    const parentRaw = p.parent;
    const parent = parentRaw && typeof parentRaw === 'object' && parentRaw.id !== undefined && parentRaw.id !== null ? {
        id: str(parentRaw.id),
        name: str(parentRaw.name),
        ...parentRaw.gone === true || parentRaw.name === null || parentRaw.name === undefined ? {
            gone: true
        } : {}
    } : null;
    return {
        id: str(p.id),
        name: str(p.name),
        caption: str(p.caption),
        created: toTime(p.created),
        likes: num(p.likes),
        comments: num(p.comments),
        copies: num(p.copies),
        liked: p.liked === true,
        mine: p.mine === true,
        parent,
        ...p.newLikes !== undefined ? {
            newLikes: num(p.newLikes)
        } : {},
        ...p.newComments !== undefined ? {
            newComments: num(p.newComments)
        } : {}
    };
}
function readComment(raw) {
    const c = raw ?? {};
    return {
        id: str(c.id),
        name: str(c.name),
        text: str(c.text),
        created: toTime(c.created),
        mine: c.mine === true
    };
}
export function createForumApi(opts) {
    const base = opts.base.replace(/\/+$/, '');
    const doFetch = opts.fetch ?? ((input, init)=>fetch(input, init));
    const timeoutMs = opts.timeoutMs ?? FORUM_TIMEOUT_MS;
    let held = readIdentity(opts.storage);
    let making = null;
    const keep = (who)=>{
        held = who;
        try {
            opts.storage?.setItem(FORUM_KEY, JSON.stringify(who));
        } catch  {}
    };
    const current = ()=>readIdentity(opts.storage) ?? held;
    const forget = ()=>{
        held = null;
        try {
            opts.storage?.setItem(FORUM_KEY, 'null');
        } catch  {}
    };
    const unknown = (e)=>e instanceof ForumError && e.line === WHO_ARE_YOU;
    async function call(method, path, body, secret) {
        const stop = new AbortController();
        const timer = setTimeout(()=>stop.abort(), timeoutMs);
        let res;
        try {
            const headers = {};
            if (body !== undefined) headers['Content-Type'] = 'application/json';
            if (secret) headers.Authorization = `Bearer ${secret}`;
            res = await doFetch(`${base}${path}`, {
                method,
                headers,
                signal: stop.signal,
                ...body !== undefined ? {
                    body: JSON.stringify(body)
                } : {}
            });
        } catch  {
            clearTimeout(timer);
            throw new ForumError(0, '');
        }
        try {
            const text = await res.text();
            let data = null;
            try {
                data = text ? JSON.parse(text) : null;
            } catch  {
                data = null;
            }
            if (!res.ok) {
                const line = data && typeof data === 'object' && typeof data.error === 'string' ? data.error : '';
                throw new ForumError(line ? res.status : 0, line);
            }
            return data;
        } catch (e) {
            if (e instanceof ForumError) throw e;
            throw new ForumError(0, '');
        } finally{
            clearTimeout(timer);
        }
    }
    const identity = ()=>{
        const have = current();
        if (have) return Promise.resolve(have);
        making ??= call('POST', '/v1/players').then((r)=>{
            const id = str(r?.id), secret = str(r?.secret);
            if (!id || !secret) throw new ForumError(0, '');
            const who = {
                id,
                secret
            };
            keep(who);
            return who;
        }).finally(()=>{
            making = null;
        });
        return making;
    };
    const authed = async (method, path, body)=>{
        try {
            return await call(method, path, body, (await identity()).secret);
        } catch (e) {
            if (!unknown(e)) throw e;
            const name = current()?.name;
            forget();
            const who = await identity();
            if (name) {
                await call('PUT', '/v1/me', {
                    name
                }, who.secret);
                keep({
                    ...who,
                    name
                });
            }
            return call(method, path, body, who.secret);
        }
    };
    const read = async (path)=>{
        try {
            return await call('GET', path, undefined, current()?.secret);
        } catch (e) {
            if (!unknown(e)) throw e;
            forget();
            return call('GET', path, undefined);
        }
    };
    const enc = encodeURIComponent;
    return {
        me: current,
        identity,
        async setName (name) {
            const clean = clip(name.trim(), LIMITS.name);
            const who = await identity();
            if (who.name === clean) return;
            await call('PUT', '/v1/me', {
                name: clean
            }, who.secret);
            keep({
                ...current() ?? who,
                name: clean
            });
        },
        async posts (tab, after) {
            const data = await read(`/v1/posts?tab=${tab}${after ? `&after=${enc(after)}` : ''}`);
            const list = Array.isArray(data?.posts) ? data.posts : [];
            const next = data?.next ?? null;
            return {
                posts: list.map(readPost),
                next: next === null || next === undefined || next === '' ? null : str(next)
            };
        },
        async post (id) {
            const data = await read(`/v1/posts/${enc(id)}`);
            const list = Array.isArray(data?.commentList) ? data.commentList : [];
            const thread = list.map(readComment).sort((a, b)=>a.created - b.created);
            const earlier = data?.earlierComments;
            return {
                ...readPost(data),
                code: str(data?.code),
                thread,
                earlier: earlier ? str(earlier) : null
            };
        },
        async earlierComments (id, before) {
            const data = await read(`/v1/posts/${enc(id)}/comments?before=${enc(before)}`);
            const thread = (Array.isArray(data?.commentList) ? data.commentList : []).map(readComment).sort((a, b)=>a.created - b.created);
            return {
                thread,
                earlier: data?.earlierComments ? str(data.earlierComments) : null
            };
        },
        async publish (p) {
            const picture = p.picture.replace(/^data:image\/jpeg;base64,/, '');
            const small = p.thumb?.replace(/^data:image\/jpeg;base64,/, '') ?? '';
            const thumb = small && small.length * 3 / 4 <= LIMITS.thumbBytes ? small : null;
            const data = await authed('POST', '/v1/posts', {
                code: p.code,
                caption: p.caption,
                picture,
                ...thumb ? {
                    thumb
                } : {},
                ...p.parent ? {
                    parent: p.parent
                } : {}
            });
            const who = current();
            if (who && !who.posted) keep({
                ...who,
                posted: true
            });
            return str(data?.id);
        },
        remove: (id)=>authed('DELETE', `/v1/posts/${enc(id)}`),
        like: (id, on)=>authed(on ? 'PUT' : 'DELETE', `/v1/posts/${enc(id)}/like`),
        copied: (id)=>authed('POST', `/v1/posts/${enc(id)}/copied`),
        async comment (id, text) {
            const c = readComment(await authed('POST', `/v1/posts/${enc(id)}/comments`, {
                text
            }));
            return {
                ...c,
                mine: true,
                name: c.name || current()?.name || '',
                text: c.text || text
            };
        },
        removeComment: (id)=>authed('DELETE', `/v1/comments/${enc(id)}`),
        async news () {
            const who = current();
            if (!who) return {
                likes: 0,
                comments: 0
            };
            const data = await call('GET', '/v1/me/news', undefined, who.secret);
            return {
                likes: num(data?.likes),
                comments: num(data?.comments)
            };
        },
        async seen (what) {
            const who = current();
            if (who) await call('POST', '/v1/me/seen', {
                what
            }, who.secret);
        },
        picture: (id)=>`${base}/pics/${enc(id)}.jpg`,
        thumb: (id)=>`${base}/pics/${enc(id)}.t.jpg`,
        link: (id)=>`${base}/p/${enc(id)}`
    };
}
