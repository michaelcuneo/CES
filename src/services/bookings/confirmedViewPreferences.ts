export const confirmedControls = ["Day View","Week View","Today","Tomorrow","This Week","Date picker","All"] as const;
export type ConfirmedControl = typeof confirmedControls[number];
const key="ces-confirmed-visible-controls";
export function readConfirmedControls():ConfirmedControl[]{
 try {const data:unknown=JSON.parse(window.localStorage.getItem(key)??"null");if(Array.isArray(data))return confirmedControls.filter(label=>data.includes(label));}catch{/* Default */}return [...confirmedControls];
}
export function saveConfirmedControls(visible:ConfirmedControl[]){window.localStorage.setItem(key,JSON.stringify(visible));}
