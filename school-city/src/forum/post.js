import { track } from '../app/analytics.js';
import { t } from '../i18n/index.js';
import { el, iconButton } from '../ui/dom.js';
import { copyText } from '../ui/files.js';
import { icon } from '../ui/icons.js';
import { whenText } from '../ui/towns.js';
import { clip, codePoints, ForumError, LIMITS } from './api.js';
import { glyph } from './glyphs.js';
export function heartButton(post, onToggle, cls = '') {
    const count = el('span', {
        class: 'lc-forum-n'
    });
    const button = el('button', {
        class: `lc-btn lc-forum-heart ${cls}`.trim(),
        attrs: {
            type: 'button',
            'data-forum': 'like'
        }
    }, [
        el('span', {
            class: 'lc-forum-glyph',
            html: icon('heart')
        }),
        count
    ]);
    const show = (p)=>{
        count.textContent = String(p.likes);
        button.setAttribute('aria-pressed', String(p.liked));
        button.classList.toggle('lc-liked', p.liked);
        const label = p.liked ? t('Take back your like') : t('Like');
        button.setAttribute('aria-label', `${label} (${p.likes})`);
        button.title = label;
    };
    show(post);
    button.addEventListener('click', (e)=>{
        e.stopPropagation();
        onToggle(button.getAttribute('aria-pressed') !== 'true');
    });
    return {
        el: button,
        show
    };
}
export function toggleLike(api, post, liked, shown, say) {
    const before = {
        liked: post.liked,
        likes: post.likes
    };
    if (before.liked === liked) return;
    post.liked = liked;
    post.likes = Math.max(0, post.likes + (liked ? 1 : -1));
    shown(post);
    if (liked) track('post_liked');
    api.like(post.id, liked).catch((e)=>{
        post.liked = before.liked;
        post.likes = before.likes;
        shown(post);
        say(e instanceof ForumError ? e.text : t("Global Village can't be reached right now."));
    });
}
export function metaLine(post, now, openParent) {
    const meta = el('div', {
        class: 'lc-forum-meta'
    }, [
        el('b', {
            class: 'lc-forum-who',
            text: post.name
        }),
        el('span', {
            text: ` · ${whenText(post.created, now)}`
        })
    ]);
    if (post.parent) {
        meta.append(el('span', {
            text: ' · '
        }));
        if (post.parent.gone || !openParent) meta.append(el('span', {
            class: 'lc-forum-parent',
            text: post.parent.gone ? t('built on a town that is gone') : t("built on {name}'s town", {
                name: post.parent.name
            })
        }));
        else {
            const parentId = post.parent.id;
            meta.append(el('button', {
                class: 'lc-forum-link',
                text: t("built on {name}'s town", {
                    name: post.parent.name
                }),
                attrs: {
                    type: 'button',
                    'data-forum': 'parent'
                },
                on: {
                    click: ()=>openParent(parentId)
                }
            }));
        }
    }
    return meta;
}
export function nameOr(name) {
    return name.trim() || t('Anonymous');
}
export function limitTo(input, max, counter) {
    const update = ()=>{
        if (codePoints(input.value) > max) input.value = clip(input.value, max);
        if (counter) counter.textContent = `${codePoints(input.value)}/${max}`;
    };
    input.addEventListener('input', update);
    update();
    return update;
}
export function createPostView(host, id) {
    const now = ()=>host.now?.() ?? Date.now();
    const body = el('div', {
        class: 'lc-forum-post-body',
        attrs: {
            'data-forum': 'post-body'
        }
    });
    const backButton = el('button', {
        class: 'lc-btn lc-round lc-forum-back-btn',
        title: t('Back'),
        attrs: {
            type: 'button',
            'aria-label': t('Back'),
            'data-forum': 'back'
        }
    }, [
        el('span', {
            class: 'lc-btn-icon',
            html: glyph('back')
        })
    ]);
    backButton.addEventListener('click', ()=>host.back());
    const close = iconButton('close', t('Close'), {
        class: 'lc-round',
        attrs: {
            'data-forum': 'close'
        },
        on: {
            click: ()=>host.close()
        }
    });
    const root = el('div', {
        class: 'lc-pop lc-forum-post',
        attrs: {
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t('A town in Global Village'),
            'data-forum': 'post',
            'data-post': id
        }
    }, [
        el('div', {
            class: 'lc-forum-post-head'
        }, [
            backButton,
            close
        ]),
        body
    ]);
    const wait = ()=>body.replaceChildren(el('p', {
            class: 'lc-forum-wait',
            text: t('Fetching the town…')
        }));
    const failed = (e)=>{
        const gone = e instanceof ForumError && e.status === 404;
        const text = gone ? t('That town is gone.') : e instanceof ForumError ? e.text : t("Global Village can't be reached right now.");
        if (!gone && (!(e instanceof ForumError) || e.unreachable)) track('forum_unreachable', {
            where: 'post'
        });
        body.replaceChildren(el('div', {
            class: 'lc-forum-state',
            attrs: {
                'data-forum': gone ? 'gone' : 'unreachable'
            }
        }, [
            el('p', {
                text
            }),
            gone ? null : el('button', {
                class: 'lc-text-btn lc-primary',
                text: t('Try again'),
                attrs: {
                    type: 'button',
                    'data-forum': 'retry'
                },
                on: {
                    click: ()=>void load()
                }
            })
        ]));
    };
    const show = (post)=>{
        const picture = el('div', {
            class: 'lc-forum-post-pic'
        }, [
            el('img', {
                attrs: {
                    src: host.api.picture(post.id),
                    alt: t('A picture of the town'),
                    draggable: 'false'
                }
            })
        ]);
        const caption = post.caption ? el('p', {
            class: 'lc-forum-post-caption',
            text: post.caption,
            attrs: {
                'data-forum': 'caption'
            }
        }) : null;
        const meta = metaLine(post, now(), (pid)=>host.openPost(pid));
        const town = {
            id: post.id,
            name: post.name,
            code: post.code
        };
        const visit = el('button', {
            class: 'lc-text-btn lc-primary',
            text: t('Visit'),
            attrs: {
                type: 'button',
                'data-forum': 'visit'
            }
        });
        visit.addEventListener('click', ()=>{
            const reason = host.app.visit(town, {
                back: ()=>host.reopen(post.id),
                copied: ()=>{
                    countCopy(host.api, post.id);
                    post.copies++;
                    host.changed(post);
                }
            });
            if (reason) return host.say(reason);
            track('post_visited');
            host.close();
        });
        const heart = heartButton(post, (liked)=>toggleLike(host.api, post, liked, (p)=>(heart.show(p), host.changed(p)), host.say), 'lc-forum-heart-big');
        const share = el('button', {
            class: 'lc-text-btn',
            text: t('Share'),
            attrs: {
                type: 'button',
                'data-forum': 'share'
            }
        });
        share.addEventListener('click', ()=>void sharePost(host, post.id));
        const actions = el('div', {
            class: 'lc-forum-actions'
        }, [
            visit,
            heart.el,
            share
        ]);
        if (post.mine) {
            const del = el('button', {
                class: 'lc-text-btn lc-forum-quiet',
                text: t('Delete'),
                attrs: {
                    type: 'button',
                    'data-forum': 'delete'
                }
            });
            del.addEventListener('click', ()=>askDelete());
            actions.append(del);
        }
        const askDelete = ()=>{
            if (root.querySelector('.lc-forum-ask')) return;
            const ask = el('div', {
                class: 'lc-forum-ask',
                attrs: {
                    'data-forum': 'delete-ask'
                }
            }, [
                el('p', {
                    text: t('Delete this post? The town itself stays in My towns.')
                }),
                el('div', {
                    class: 'lc-confirm-buttons'
                }, [
                    el('button', {
                        class: 'lc-text-btn lc-primary',
                        text: t('Delete'),
                        attrs: {
                            type: 'button',
                            'data-forum': 'delete-yes'
                        },
                        on: {
                            click: ()=>{
                                ask.remove();
                                host.api.remove(post.id).then(()=>{
                                    host.say(t('Post deleted.'));
                                    host.removed(post.id);
                                }, (e)=>host.say(e instanceof ForumError ? e.text : t("Global Village can't be reached right now.")));
                            }
                        }
                    }),
                    el('button', {
                        class: 'lc-text-btn',
                        text: t('Keep it'),
                        attrs: {
                            type: 'button',
                            'data-forum': 'delete-no'
                        },
                        on: {
                            click: ()=>ask.remove()
                        }
                    })
                ])
            ]);
            actions.after(ask);
        };
        const list = el('ol', {
            class: 'lc-forum-comments',
            attrs: {
                'data-forum': 'comments'
            }
        });
        const row = (c)=>{
            const li = el('li', {
                class: 'lc-forum-comment',
                attrs: {
                    'data-comment': c.id
                }
            }, [
                el('b', {
                    class: 'lc-forum-who',
                    text: c.name
                }),
                el('span', {
                    class: 'lc-forum-said',
                    text: c.text
                }),
                el('small', {
                    class: 'lc-forum-when',
                    text: whenText(c.created, now())
                })
            ]);
            if (c.mine) {
                li.append(el('button', {
                    class: 'lc-forum-link lc-forum-del',
                    text: t('Delete'),
                    attrs: {
                        type: 'button',
                        'data-forum': 'comment-delete'
                    },
                    on: {
                        click: ()=>host.api.removeComment(c.id).then(()=>{
                                li.remove();
                                post.thread = post.thread.filter((x)=>x.id !== c.id);
                                post.comments = Math.max(0, post.comments - 1);
                                host.changed(post);
                                showCount();
                            }, (e)=>host.say(e instanceof ForumError ? e.text : t("Global Village can't be reached right now.")))
                    }
                }));
            }
            return li;
        };
        const countLine = el('h3', {
            class: 'lc-forum-comments-head'
        });
        const showCount = ()=>{
            countLine.textContent = post.comments ? t({
                one: '{n} comment',
                other: '{n} comments'
            }, {
                n: post.comments
            }) : t('No comments yet.');
        };
        showCount();
        list.replaceChildren(...post.thread.map(row));
        let before = post.earlier;
        const earlier = el('button', {
            class: 'lc-text-btn lc-forum-earlier',
            text: t('Earlier comments'),
            attrs: {
                type: 'button',
                'data-forum': 'earlier'
            }
        });
        earlier.toggleAttribute('hidden', !before);
        earlier.addEventListener('click', ()=>{
            if (!before) return;
            earlier.disabled = true;
            host.api.earlierComments(post.id, before).then((page)=>{
                post.thread.unshift(...page.thread);
                list.prepend(...page.thread.map(row));
                before = page.earlier;
                earlier.toggleAttribute('hidden', !before);
                earlier.disabled = false;
            }, (e)=>{
                earlier.disabled = false;
                host.say(e instanceof ForumError ? e.text : t("Global Village can't be reached right now."));
            });
        });
        const me = host.api.me();
        const nameBox = me?.name ? null : el('input', {
            class: 'lc-forum-input lc-forum-name',
            attrs: {
                type: 'text',
                placeholder: t('Your name'),
                'aria-label': t('Your name'),
                autocomplete: 'nickname',
                enterkeyhint: 'next',
                'data-forum': 'name'
            }
        });
        if (nameBox) limitTo(nameBox, LIMITS.name);
        const text = el('textarea', {
            class: 'lc-forum-input lc-forum-text',
            attrs: {
                rows: '2',
                placeholder: t('Say something…'),
                'aria-label': t('Say something…'),
                enterkeyhint: 'send',
                'data-forum': 'comment-text'
            }
        });
        const counter = el('small', {
            class: 'lc-forum-counter',
            attrs: {
                'aria-hidden': 'true'
            }
        });
        const recount = limitTo(text, LIMITS.comment, counter);
        const send = el('button', {
            class: 'lc-text-btn lc-primary lc-forum-send',
            text: t('Send'),
            attrs: {
                type: 'button',
                'data-forum': 'send'
            }
        });
        let sending = false;
        const submit = async ()=>{
            const said = text.value.trim();
            if (sending || !said) return;
            const name = nameBox ? nameOr(nameBox.value) : '';
            sending = true;
            send.disabled = true;
            try {
                if (nameBox) await host.api.setName(name);
                const c = await host.api.comment(post.id, said);
                track('comment_posted');
                post.thread.push(c);
                post.comments++;
                list.append(row(c));
                text.value = '';
                recount();
                nameBox?.remove();
                showCount();
                host.changed(post);
                list.lastElementChild?.scrollIntoView?.({
                    block: 'nearest'
                });
            } catch (e) {
                host.say(e instanceof ForumError ? e.text : t("Global Village can't be reached right now."));
            } finally{
                sending = false;
                send.disabled = false;
            }
        };
        send.addEventListener('click', ()=>void submit());
        text.addEventListener('keydown', (e)=>{
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                void submit();
            }
        });
        text.addEventListener('focus', ()=>setTimeout(()=>form.scrollIntoView?.({
                    block: 'end'
                }), 300));
        const form = el('div', {
            class: 'lc-forum-say',
            attrs: {
                'data-forum': 'say'
            }
        }, [
            nameBox,
            el('div', {
                class: 'lc-forum-say-row'
            }, [
                el('div', {
                    class: 'lc-forum-say-box'
                }, [
                    text,
                    counter
                ]),
                send
            ])
        ]);
        body.replaceChildren(picture, ...caption ? [
            caption
        ] : [], meta, actions, el('section', {
            class: 'lc-forum-thread'
        }, [
            countLine,
            earlier,
            list,
            form
        ]));
    };
    let ticket = 0;
    const load = async ()=>{
        const mine = ++ticket;
        wait();
        try {
            const post = await host.api.post(id);
            if (mine === ticket) show(post);
        } catch (e) {
            if (mine === ticket) failed(e);
        }
    };
    void load();
    track('post_opened');
    return {
        el: root,
        id
    };
}
export function countCopy(api, id) {
    track('post_copied');
    api.copied(id).catch(()=>undefined);
}
export async function sharePost(host, id) {
    const link = host.api.link(id);
    track('post_shared');
    if (await copyText(link)) host.say(t('Link copied'));
    else if (host.linkBox) host.linkBox(t('Copy this link to share the town:'), link);
    else host.say(link);
}
