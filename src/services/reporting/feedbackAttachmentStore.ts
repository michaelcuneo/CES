// Prototype-only storage. Files are held in this browser's IndexedDB, not Azure.
// Production must use authorised access, encryption, retention and secure document storage.
const databaseName="ces-feedback-evidence-demo";
const storeName="attachments";

export type FeedbackAttachment={id:string;clientId:string;name:string;addedAt:string;size:number;file:Blob};
export type FeedbackAttachmentMeta=Omit<FeedbackAttachment,"file">;

function openDb():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(databaseName,1);
    request.onupgradeneeded=()=>{
      const db=request.result;
      if(!db.objectStoreNames.contains(storeName)){
        const store=db.createObjectStore(storeName,{keyPath:"id"});
        store.createIndex("clientId","clientId",{unique:false});
      }
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error??new Error("Feedback document storage unavailable"));
  });
}
async function transact<T>(mode:IDBTransactionMode,worker:(store:IDBObjectStore,finish:(value:T)=>void,fail:(error:Error)=>void)=>void):Promise<T>{
  const db=await openDb();
  return new Promise((resolve,reject)=>{
    let value:T;
    let hasValue=false;
    const transaction=db.transaction(storeName,mode);
    transaction.oncomplete=()=>{db.close();resolve(value);};
    transaction.onerror=()=>{db.close();reject(transaction.error??new Error("Feedback document storage error"));};
    transaction.onabort=()=>{db.close();reject(transaction.error??new Error("Feedback document storage aborted"));};
    worker(transaction.objectStore(storeName),result=>{value=result;hasValue=true;},error=>{if(hasValue)return;transaction.abort();reject(error);});
  });
}
export async function listFeedbackAttachments():Promise<FeedbackAttachment[]>{
  return transact<FeedbackAttachment[]>("readonly",(store,finish)=>{
    const req=store.getAll();
    req.onsuccess=()=>finish(req.result as FeedbackAttachment[]);
  });
}
export async function saveFeedbackAttachment(clientId:string,file:File):Promise<void>{
  if(!clientId)throw new Error("Select a client first.");
  if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))throw new Error("Only PDF documents are supported.");
  if(file.size>10*1024*1024)throw new Error("Each PDF must be 10 MB or less.");
  const item:FeedbackAttachment={
    id:crypto.randomUUID(),clientId,name:file.name,addedAt:new Date().toISOString(),
    size:file.size,file:new Blob([file],{type:"application/pdf"})
  };
  await transact<void>("readwrite",(store,finish)=>{
    const req=store.put(item);
    req.onsuccess=()=>finish(undefined);
  });
}
export async function deleteFeedbackAttachment(id:string):Promise<void>{
  await transact<void>("readwrite",(store,finish)=>{
    const req=store.delete(id);
    req.onsuccess=()=>finish(undefined);
  });
}
