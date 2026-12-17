const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('museHost',Object.freeze({
  listen(fn){ipcRenderer.on('state',(_,data)=>fn(data));ipcRenderer.send('ready')},
  action(name,value=null){ipcRenderer.send('action',name,value)},
  active(fn){ipcRenderer.on('activity',(_,value)=>fn(value))},
  press(fn){ipcRenderer.on('tap',()=>fn())},
  appearanceError(fn){ipcRenderer.on('appearance-error',()=>fn())},
  query(name,payload){return ipcRenderer.invoke('query',name,payload)},
  cursor(fn){ipcRenderer.on('hover',(_,x,y)=>fn(x,y))}
}));
