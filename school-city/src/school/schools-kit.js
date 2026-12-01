const BUILD = {
    university: '搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。',
    'high-school': '搭一栋 2～3 层、占 4～16 格的楼，紧挨着路，旁边留 6 格以上空草地，并用栅栏围起来：它会成为中学。',
    'primary-school': '搭一栋只有一层、占 3～9 格的楼，紧挨着路，旁边留 4 格以上空草地，并用栅栏围起来：它会成为小学。'
};
let turn = 0;
export function ask(q, right, wrong) {
    const at = turn++ % 4;
    const options = [
        ...wrong
    ];
    options.splice(at, 0, right);
    return {
        q,
        options,
        a: at
    };
}
export function skill(id, name, icon, lesson, q1, q2) {
    return {
        id,
        name,
        icon,
        lesson,
        quiz: [
            q1,
            q2
        ]
    };
}
export function school(kind, id, name, short, en, icon, motto, color, skills) {
    return {
        id,
        name,
        short,
        en,
        icon,
        uni: kind === 'university',
        motto,
        color,
        kind,
        build: BUILD[kind],
        skills
    };
}
