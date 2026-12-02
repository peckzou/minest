import { defineFact } from './api.js';
const socketIndex = defineFact('socketsByType', (f)=>{
    const byType = new Map();
    for (const s of f.shape.sockets){
        const list = byType.get(s.type);
        if (list) list.push(s);
        else byType.set(s.type, [
            s
        ]);
    }
    return byType;
});
const featureIndex = defineFact('featuresByType', (f)=>{
    const byType = new Map();
    for (const feature of f.shape.features){
        const list = byType.get(feature.type);
        if (list) list.push(feature);
        else byType.set(feature.type, [
            feature
        ]);
    }
    return byType;
});
const socketsById = defineFact('socketsById', (f)=>new Map(f.shape.sockets.map((s)=>[
            s.id,
            s
        ])));
export function socketsOfType(f, type) {
    return socketIndex(f).get(type) ?? [];
}
export function featuresOfType(f, type) {
    return featureIndex(f).get(type) ?? [];
}
export function socketById(f, id) {
    return socketsById(f).get(id);
}
export { socketIndex as socketsByType, featureIndex as featuresByType, socketsById };
