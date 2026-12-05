/* Londres 2026 · utilidades v3. La URL de Drive nunca se publica en el repositorio. */
(function(){
"use strict";
const KEY="london2026_private_drive_link";
/* A portable folder code, not an authentication credential.
   No folder ID is embedded in the site. Drive enforces account permissions. */
const CODE_PREFIX="POLAR-";
function folderId(value){
  const raw=String(value||"").trim();
  if(raw.startsWith(CODE_PREFIX)){
    const id=raw.slice(CODE_PREFIX.length);
    return /^[A-Za-z0-9_-]{12,100}$/.test(id)?id:"";
  }
  try{
    const url=new URL(raw);
    if(url.protocol!=="https:"||url.hostname!=="drive.google.com")return "";
    const m=url.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]{12,100})\/?$/);
    return m?m[1]:"";
  }catch(e){return ""}
}
function validateDrive(value){
  const id=folderId(value);
  return id?"https://drive.google.com/drive/folders/"+id:"";
}
function setDriveStatus(message){
  const box=document.getElementById("private-drive-status");
  if(box)box.textContent=message;
}
function storedDrive(){try{return validateDrive(localStorage.getItem(KEY)||"")}catch(e){return ""}}
window.savePrivateDrive=function(){
  const input=document.getElementById("private-drive-input");
  const candidate=validateDrive(input?.value||"");
  if(!candidate){setDriveStatus("Introduce el código POLAR-… completo (respeta mayúsculas y minúsculas) o el enlace a una carpeta de Drive.");return}
  try{localStorage.setItem(KEY,candidate)}catch(e){setDriveStatus("Este navegador no permite guardar el acceso.");return}
  refreshDrivePanel();
  setDriveStatus("Carpeta vinculada. Pulsa Abrir / subir tickets y accede con tu cuenta de Google autorizada.");
};
window.forgetPrivateDrive=function(){
  try{localStorage.removeItem(KEY)}catch(e){}
  refreshDrivePanel();
  setDriveStatus("Acceso quitado de este dispositivo. Los documentos siguen intactos en Drive.");
};
window.openPrivateDrive=function(){
  const link=storedDrive();
  if(link){window.open(link,"_blank","noopener,noreferrer");return}
  switchTab("files");
  document.getElementById("private-drive-input")?.focus();
  document.getElementById("private-drive-panel")?.scrollIntoView({behavior:"smooth",block:"start"});
};
window.copyPrivateDriveCode=async function(){
  const id=folderId(storedDrive());if(!id)return;
  const code=CODE_PREFIX+id;
  try{await navigator.clipboard.writeText(code);setDriveStatus("Código copiado. Compártelo únicamente con vuestra patrulla.");}
  catch(e){const input=document.getElementById("private-drive-input");input.value=code;input.focus();input.select();setDriveStatus("Copia el código seleccionado y pásaselo a tus compañeros.");}
};
function refreshDrivePanel(){
  const input=document.getElementById("private-drive-input"),link=storedDrive(),id=folderId(link);
  if(input)input.value=id?CODE_PREFIX+id:"";
  const open=document.getElementById("private-drive-open");
  if(open){open.hidden=!link;open.href=link||"#"}
  for(const name of ["private-drive-forget","private-drive-copy"]){
    const button=document.getElementById(name);if(button)button.hidden=!link;
  }
  const state=document.getElementById("private-drive-state");
  if(state)state.textContent=link?"Carpeta vinculada · iniciar sesión en Drive al abrir":"Introduce el código del grupo";
}
function setupPrivateDrive(){
  const view=document.getElementById("files-view");
  if(!view||document.getElementById("private-drive-panel"))return;
  const html=document.createElement("section");
  html.id="private-drive-panel";html.className="private-drive-panel";
  html.innerHTML=
  '<div class="private-kicker">LA PATRULLA POLAR · TICKETS COMPARTIDOS</div>'+
  '<h3>🔑 Vuestro código de viaje</h3>'+
  '<p id="private-drive-state" style="font-weight:750">Introduce el código del grupo</p>'+
  '<p>Los tres podéis vincular la misma carpeta de Drive. Lo que subáis allí estará disponible para las cuentas con permiso, sin importar qué móvil uséis.</p>'+
  '<form id="private-drive-form"><label for="private-drive-input">Código del viaje o enlace de la carpeta</label>'+
  '<input id="private-drive-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="POLAR-…" required />'+
  '<div class="private-actions"><button class="primary-btn" type="submit">Vincular código</button>'+
  '<a class="small-btn" id="private-drive-open" href="#" target="_blank" rel="noopener noreferrer" hidden>📂 Abrir / subir tickets ↗</a>'+
  '<button class="small-btn" id="private-drive-copy" type="button" onclick="copyPrivateDriveCode()" hidden>Copiar código</button>'+
  '<button class="small-btn" id="private-drive-forget" type="button" onclick="forgetPrivateDrive()" hidden>Desvincular</button></div></form>'+
  '<div class="private-warning">🔒 El código identifica la carpeta, no es una contraseña. En Drive mantened «Acceso general → Restringido» y añadid las tres cuentas como editoras para que todas puedan subir archivos. No pongáis los tickets en GitHub. Descargad las tarjetas de embarque antes de salir por si no hay Internet.</div>'+
  '<p id="private-drive-status" role="status" aria-live="polite"></p>';
  const head=view.querySelector(".pp-page-index");
  if(head)head.after(html);else view.prepend(html);
  html.querySelector("#private-drive-form").addEventListener("submit",e=>{e.preventDefault();window.savePrivateDrive()});
  refreshDrivePanel();
}
let expanded=false;
window.toggleFullMap=function(){
  expanded=!expanded;
  document.body.classList.toggle("map-expanded",expanded);
  const b=document.getElementById("expand-map");
  if(b)b.textContent=expanded?"✕ Cerrar mapa":"⛶ Ampliar mapa";
  setTimeout(()=>{try{map?.invalidateSize()}catch(e){}},170);
};
window.centerDayMap=function(){
  try{
    const points=[],seen=new Set();
    for(const stop of DAYS[state.day]?.stops||[]){
      if(!stop.place||seen.has(stop.place)||!PLACE[stop.place])continue;
      points.push(PLACE[stop.place]);seen.add(stop.place);
    }
    if(map&&typeof L!=="undefined"&&points.length)map.fitBounds(points,{padding:[46,46],maxZoom:14});
  }catch(e){}
};
window.nextDayStop=function(){
  const list=[];
  for(const s of DAYS[state.day]?.stops||[]){
    if(s.place&&PLACE[s.place]&&!list.includes(s.place))list.push(s.place);
  }
  if(!list.length)return;
  const opened=map&&typeof L!=="undefined"?map.getCenter():null;
  let current=-1;
  const active=document.querySelector(".map-stop-chip.active");
  if(active)current=list.indexOf(active.dataset.place);
  const next=list[(current+1)%list.length];
  const index=DAYS[state.day].stops.findIndex(s=>s.place===next);
  if(index>=0)window.focusStop(index+1);
};
function setupMapTools(){
  const row=document.querySelector(".map-under");
  if(!row||document.getElementById("map-tools"))return;
  const tools=document.createElement("div");
  tools.className="map-tools";tools.id="map-tools";
  tools.innerHTML=
    '<span class="tiny muted">Toca una parada para ver foto y detalles</span>'+
    '<div class="private-actions" style="display:flex;gap:6px;flex-wrap:wrap">'+
    '<button type="button" class="map-tool-btn" onclick="nextDayStop()">Siguiente →</button>'+
    '<button type="button" class="map-tool-btn" onclick="centerDayMap()">Ver todas</button>'+
    '<button type="button" id="expand-map" class="map-tool-btn" onclick="toggleFullMap()">⛶ Ampliar mapa</button></div>';
  row.before(tools);
}
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&expanded)window.toggleFullMap();
});
setupPrivateDrive();
setupMapTools();
})();