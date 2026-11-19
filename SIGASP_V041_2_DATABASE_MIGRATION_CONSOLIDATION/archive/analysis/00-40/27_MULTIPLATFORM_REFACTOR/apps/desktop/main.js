const {app,BrowserWindow}=require("electron");
const path=require("path");
function createWindow(){
 const win=new BrowserWindow({
  width:1400,height:900,
  webPreferences:{contextIsolation:true,nodeIntegration:false,preload:path.join(__dirname,"preload.js")}
 });
 win.loadURL(process.env.SIGASP_WEB_URL||"http://localhost:3000");
}
app.whenReady().then(createWindow);
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit();});
