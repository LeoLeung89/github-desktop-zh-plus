const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desk',{call:(k,x)=>ipcRenderer.invoke('desk',k,x),listen:f=>ipcRenderer.on('news',(_,k,v)=>f(k,v))})
