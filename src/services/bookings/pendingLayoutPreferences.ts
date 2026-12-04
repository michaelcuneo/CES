export const pendingColumnKeys = ["Date & time","Client","Actions","Communication"] as const;
export type PendingColumn = typeof pendingColumnKeys[number];
export type PendingLayout = {order:PendingColumn[]; hidden:PendingColumn[]; primaryActions:string[]; extraActions:string[]};
const key="ces-pending-layout-v2";
const defaults:PendingLayout={order:[...pendingColumnKeys],hidden:[],primaryActions:["Confirm","Rebook"],extraActions:["Attended","Cancel","Safety","Welfare"]};
export function readPendingLayout():PendingLayout {
  try {
    const raw=JSON.parse(window.localStorage.getItem(key)||"{}") as Partial<PendingLayout>;
    const valid=(value:unknown,options:readonly string[]):string[]=>Array.isArray(value)?value.filter((item):item is string=>typeof item==="string"&&options.includes(item)):[];
    const order=valid(raw.order,pendingColumnKeys) as PendingColumn[];
    const arranged = ["Date & time","Client","Actions","Communication"] as PendingColumn[];
    const actions=["Confirm","Attended","Rebook","Cancel","Safety","Welfare"];
    const main=valid(raw.primaryActions,actions);
    const extra=valid(raw.extraActions,actions).filter(x=>!main.includes(x));
    return {order:[...new Set([...arranged,...order])],hidden:valid(raw.hidden,pendingColumnKeys).filter(x=>x!=="Date & time"&&x!=="Client"&&x!=="Actions") as PendingColumn[],primaryActions:raw.primaryActions?main:defaults.primaryActions,extraActions:raw.extraActions?extra:defaults.extraActions};
  } catch {return {...defaults,order:[...defaults.order],hidden:[],primaryActions:[...defaults.primaryActions],extraActions:[...defaults.extraActions]};}
}
export function savePendingLayout(value:PendingLayout){window.localStorage.setItem(key,JSON.stringify(value));window.dispatchEvent(new Event("ces-pending-layout-changed"));}
