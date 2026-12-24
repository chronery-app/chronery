/* CHRONERY — version 1.0.0
 * Application complète : remplacer uniquement js/app.js.
 * Conserve la base chronery.database et le module storage.js existant.
 */
import {
    loadDatabase, updateDatabase, addItem, updateItem, deleteItem,
    exportDatabase, importDatabase
} from "./modules/storage.js";

const $ = id => document.getElementById(id);
const pages = {accueil:"Accueil",agenda:"Agenda",taches:"Tâches",planification:"Planification",statistiques:"Statistiques",parametres:"Paramètres"};
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(2,"0");
const dk = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const dt = d => dk(d)+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
const today = () => new Date();
const date = s => new Date(s);
const day = d => new Date(d.getFullYear(),d.getMonth(),d.getDate());
const fromKey = s => date(s+"T00:00:00");
const addDays = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,d.getHours(),d.getMinutes(),d.getSeconds());
const weekStart = d => addDays(day(d),-((d.getDay()+6)%7));
const monthStart = d => new Date(d.getFullYear(),d.getMonth(),1);
const monthEnd = d => new Date(d.getFullYear(),d.getMonth()+1,1);
const fmt = (d,opts) => d.toLocaleDateString("fr-FR",opts);
const time = d => d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
const hours = n => (n/3600000).toLocaleString("fr-FR",{maximumFractionDigits:2})+" h";
const safeColor = c => /^#[0-9a-f]{6}$/i.test(c||"")?c:"#368b78";
const pri = {high:"Haute",normal:"Normale",low:"Basse"};
const weekdays = ["Lun.","Mar.","Mer.","Jeu.","Ven.","Sam.","Dim."];
const listDays = (start,end) => {const a=[];for(let d=day(start);d<end;d=addDays(d,1))a.push(d);return a;};
let db, current="accueil", selected=day(today()), statsMonth=monthStart(today()), view="month", calendarFilter="", query="", taskFilter="open", editing=null, toastTimer;

const style=document.createElement("style");
style.id="chronery-complete-css";
style.textContent=`
:root{--surface:#fff;--background:#f4f6f8;--primary:#172d38;--secondary:#254653;--text:#172d38;--muted:#697982;--border:#e1e7eb;--accent:#368b78;color-scheme:light}
body.ch-dark{--surface:#202f38;--background:#14232c;--text:#e3edf0;--muted:#a9bac0;--border:#384b55;--primary:#172d38;--secondary:#284651;color-scheme:dark}
html,body{width:100%;margin:0;max-width:100%;overflow-x:hidden}.app-layout{display:flex;flex-direction:column;min-height:100dvh}.sidebar{position:sticky;top:0;z-index:20;width:100%;height:auto;display:flex;flex-direction:row;align-items:center;gap:26px;padding:12px 26px;overflow:visible}.brand{flex:none;padding:0}.brand h1{font-size:21px;letter-spacing:2px}#navigation{display:flex;flex-direction:row;align-items:center;gap:5px;flex-wrap:wrap}#navigation a{padding:10px 13px;white-space:nowrap;font-size:14px}.workspace{max-width:1700px;width:100%;min-width:0;margin:0 auto;padding:24px 30px}.header{margin-bottom:20px;padding-bottom:15px}.header h2{color:var(--text);font-size:26px}.card{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:12px;padding:20px;min-width:0}.ch-stack{display:flex;flex-direction:column;gap:16px}.ch-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ch-between{justify-content:space-between}.ch-row h3,.card h3{margin:0;font-size:17px}.ch-muted{color:var(--muted);font-size:13px}.ch-heading{font-size:28px;line-height:1.2;margin:0}.ch-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.ch-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}.ch-stat{display:flex;flex-direction:column;gap:5px}.ch-stat strong{font-size:28px;letter-spacing:-.7px}.ch-stat span{font-size:12px;color:var(--muted)}.ch-hero{background:linear-gradient(115deg,#172d38,#315b62);color:white;padding:25px;border:0}.ch-hero .ch-muted{color:#c3d6d9}.ch-btn{border:1px solid var(--border);border-radius:8px;padding:8px 12px;background:var(--surface);color:var(--text);font:inherit;cursor:pointer;line-height:1.35}.ch-btn:hover{filter:brightness(.96)}.ch-btn.primary{background:#318575;color:white;border-color:#318575;font-weight:650}.ch-btn.selected{background:#dceee8;color:#175c4c;border-color:#a6cfc0;font-weight:650}.ch-btn.danger{color:#c74949}.ch-btn.small{font-size:12px;padding:6px 9px}.ch-input,.ch-select,.ch-textarea{border:1px solid var(--border);border-radius:7px;padding:8px 10px;background:var(--surface);color:var(--text);font:inherit;width:100%;min-width:0}.ch-input:focus,.ch-select:focus,.ch-textarea:focus{outline:2px solid var(--accent)}.ch-search{max-width:240px}.ch-filter{width:auto;max-width:100%}.ch-empty{color:var(--muted);padding:28px 8px;text-align:center;font-size:14px}.ch-line{border-bottom:1px solid var(--border);padding:11px 0;display:flex;align-items:center;gap:10px;min-width:0}.ch-line:last-child{border-bottom:0}.ch-grow{flex:1;min-width:0;overflow-wrap:anywhere}.ch-line strong{display:block;font-size:14px}.ch-dot{display:inline-block;width:10px;height:10px;border-radius:50%;flex:none;background:var(--event-color,#368b78)}.ch-label{font-size:11px;color:var(--muted)}.ch-pill{border-radius:6px;padding:4px 7px;background:var(--background);font-size:11px;white-space:nowrap}.ch-past{color:#d55656!important}.ch-done{text-decoration:line-through;color:var(--muted)}.ch-cal{padding:0;overflow:hidden}.ch-calendar-toolbar{padding:13px 15px;border-bottom:1px solid var(--border)}.ch-period{font-size:21px;font-weight:700;text-transform:capitalize}.ch-weekdays,.ch-month-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.ch-weekdays div{text-align:center;padding:9px 3px;color:var(--muted);font-size:12px}.ch-cell{min-width:0;min-height:116px;border-top:1px solid var(--border);border-right:1px solid var(--border);padding:5px;overflow:hidden}.ch-cell:nth-child(7n){border-right:0}.ch-cell.other{background:var(--background);color:var(--muted)}.ch-cell.is-today{background:color-mix(in srgb,var(--accent) 10%,var(--surface))}.ch-day-num{background:transparent;border:0;color:inherit;padding:5px 8px;border-radius:6px;font-weight:700;cursor:pointer}.ch-cell.is-today .ch-day-num{background:var(--accent);color:white}.ch-add-day{border:0;background:transparent;color:var(--muted);font-size:16px;padding:0 6px;cursor:pointer}.ch-event{display:block;width:100%;text-align:left;border:0;border-left:3px solid var(--event-color);border-radius:4px;background:color-mix(in srgb,var(--event-color) 18%,var(--surface));color:var(--text);padding:5px 6px;font:inherit;font-size:11px;margin:3px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.ch-scroll{overflow:auto;max-height:650px}.ch-time-grid{display:grid;grid-template-columns:54px repeat(var(--days),minmax(116px,1fr));min-width:var(--minwidth);height:1152px}.ch-time-head{display:grid;grid-template-columns:54px repeat(var(--days),minmax(116px,1fr));min-width:var(--minwidth);position:sticky;top:0;z-index:4;background:var(--surface);border-bottom:1px solid var(--border)}.ch-time-head>div{padding:8px;text-align:center;font-size:12px;min-width:0}.ch-time-side{position:relative}.ch-hour{position:absolute;font-size:11px;right:5px;color:var(--muted)}.ch-daycol{position:relative;border-left:1px solid var(--border);background:repeating-linear-gradient(to bottom,transparent 0,transparent 47px,var(--border) 47px,var(--border) 48px);cursor:pointer}.ch-block{position:absolute;border:0;border-left:3px solid var(--event-color);border-radius:4px;background:color-mix(in srgb,var(--event-color) 23%,var(--surface));color:var(--text);padding:3px 5px;text-align:left;overflow:hidden;font:inherit;font-size:11px;cursor:pointer}.ch-list-day{font-weight:700;padding:12px 0 3px;text-transform:capitalize}.ch-modal{border:1px solid var(--border);border-radius:13px;background:var(--surface);color:var(--text);width:min(540px,calc(100vw - 24px));max-height:90dvh;padding:21px;box-shadow:0 12px 60px #10253055;margin:auto}.ch-modal::backdrop{background:#142b36a0}.ch-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-top:17px}.ch-field{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:650}.ch-field.full{grid-column:1/-1}.ch-field input,.ch-field select,.ch-field textarea{font-weight:400}.ch-actions{display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-top:16px;flex-wrap:wrap}.ch-actions .danger{margin-right:auto}.ch-notice{margin:8px 0 0;color:#cc8051;font-size:12px}.ch-bar{height:9px;border-radius:6px;background:var(--border);overflow:hidden}.ch-bar>span{display:block;height:100%;border-radius:6px;background:var(--event-color,#368b78)}.ch-progress{width:100%;accent-color:var(--accent)}#chronery-toast{position:fixed;right:15px;bottom:15px;z-index:50;padding:12px 18px;border-radius:8px;background:#172d38;color:#fff;box-shadow:0 4px 18px #0003;max-width:92vw}.ch-hidden{display:none!important}.ch-check{accent-color:var(--accent);width:18px;height:18px;flex:none}.ch-settings{max-width:950px}
@media(max-width:1050px){.sidebar{gap:12px;padding:10px 16px}.brand h1{font-size:19px}#navigation a{padding:8px;font-size:13px}.workspace{padding:20px}.ch-period{font-size:18px}}
@media(max-width:760px){.sidebar{position:relative;flex-direction:column;align-items:stretch;gap:8px}.brand{text-align:center}#navigation{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#navigation a{text-align:center;white-space:normal;padding:8px 3px;font-size:12px}.workspace{padding:13px}.header{margin-bottom:13px}.ch-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ch-two{grid-template-columns:minmax(0,1fr)}.ch-cell{min-height:88px;padding:2px}.ch-event{font-size:10px;padding:3px}.ch-calendar-toolbar{padding:9px}.ch-search{max-width:none}.ch-stat strong{font-size:24px}.card{padding:14px}.ch-cal{padding:0}.ch-heading{font-size:23px}}
@media(max-width:390px){.workspace{padding:8px}.ch-cell{min-height:76px}.ch-day-num{padding:3px}.ch-add-day{padding:0 2px}.ch-event{font-size:9px}.ch-btn{padding:7px 9px;font-size:12px}.ch-modal{padding:15px}}
`;
style.textContent += `
/* Tableau de bord 0.2.1 : navigation et zones centrées */
#app .sidebar{flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:13px 20px}
#app .brand{width:100%;text-align:center}
#app .brand h1{font-size:24px;letter-spacing:3.5px}
#app #navigation{width:100%;justify-content:center;align-items:center}
#app #navigation a{padding:9px 16px;text-align:center}
#app .workspace{padding:23px 30px}
#app .header{flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:4px;padding-bottom:15px;margin-bottom:18px}
#app #page-title{font-size:28px;letter-spacing:-.7px}
#app #current-date{text-transform:capitalize;font-size:13px}
#app:has(#navigation a[data-page="accueil"].active) #page-content{max-width:1280px;margin:0 auto}
.ch-dashboard-pro{display:grid;gap:17px}
.ch-dash-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:9px;margin-bottom:2px}
.ch-dash-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
#app .ch-dash-kpi{padding:18px 9px;min-height:132px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-top:3px solid #368b78}
#app .ch-dash-kpi.alert{border-top-color:#bd5353}
.ch-dash-kpi strong{font-size:32px;line-height:1.13;font-weight:750;letter-spacing:-.9px;color:var(--text);overflow-wrap:anywhere}
.ch-dash-kpi.alert strong{color:#cb5656}
.ch-dash-label{font-size:12px;font-weight:650;color:var(--text)}
.ch-dash-detail{font-size:11px;color:var(--muted);max-width:100%}
.ch-dash-columns{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:16px;align-items:stretch}
.ch-dash-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
#app .ch-dash-panel{padding:18px 20px;min-width:0}
.ch-dash-panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;flex-wrap:wrap}
.ch-dash-panel-head h3{font-size:16px;font-weight:750;text-align:left;letter-spacing:-.2px}
.ch-dash-panel-head p{margin:4px 0 0;text-transform:capitalize}
.ch-dash-week-nav{gap:4px}
.ch-dash-week-total{text-align:center;margin:10px 0 16px;display:grid;gap:4px}
.ch-dash-week-total strong{font-size:29px;font-weight:750;letter-spacing:-.7px}
.ch-dash-week-total span{font-size:12px;color:var(--muted)}
.ch-dash-chart{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:9px;align-items:end}
.ch-dash-day{font:inherit;border:0;background:transparent;color:var(--text);display:grid;gap:5px;justify-items:center;min-width:0;padding:4px;border-radius:8px;cursor:pointer}
.ch-dash-day:hover{background:var(--background)}
.ch-dash-day.current{background:color-mix(in srgb,var(--accent) 10%,var(--surface))}
.ch-dash-chart-value{font-size:11px;font-weight:650;white-space:nowrap}
.ch-dash-track{width:min(35px,90%);height:105px;background:var(--background);border-radius:5px;position:relative;overflow:hidden;border:1px solid var(--border)}
.ch-dash-track span{position:absolute;bottom:0;left:0;right:0;background:#368b78;border-radius:4px;min-height:0}
.ch-dash-day.current .ch-dash-track span{background:#236453}
.ch-dash-dayname{font-size:12px;font-weight:650;text-transform:capitalize}
.ch-dash-day small{color:var(--muted);font-size:11px}
.ch-dash-note{text-align:center;margin-top:12px;font-size:11px}
.ch-dash-allocation{margin:13px 0}
.ch-dash-allocation .ch-row{font-size:13px}
.ch-dash-allocation .ch-bar,.ch-dash-objective .ch-bar{margin-top:7px}
.ch-dash-divider{height:1px;background:var(--border);margin:18px 0}
.ch-dash-panel>.ch-bar{margin-top:8px}
.ch-dash-event{display:flex;gap:10px;align-items:center;padding:11px 0;border-bottom:1px solid var(--border)}
.ch-dash-event:last-child{border-bottom:0}
.ch-dash-event-time{flex:0 0 102px;font-size:12px;font-weight:650;line-height:1.3}
.ch-dash-state{color:var(--muted);font-size:11px;padding:4px 7px;background:var(--background);border-radius:5px;white-space:nowrap}
.ch-dash-state.running{color:#22745b;background:#e4f2e9}
.ch-dash-objective{display:grid;gap:5px;padding:12px 0;border-bottom:1px solid var(--border)}
.ch-dash-objective:last-child{border:0}
.ch-dash-objective strong{overflow-wrap:anywhere}
.ch-dashboard-pro .ch-empty{min-height:94px;display:grid;place-items:center}
body.ch-dark .ch-dash-state.running{background:#284e43;color:#c0e8d6}
@media(max-width:1050px){.ch-dash-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.ch-dash-columns{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ch-dash-event{flex-wrap:wrap}.ch-dash-event-time{flex-basis:100%}}
@media(max-width:760px){#app .workspace{padding:13px}#app .sidebar{padding:12px 8px}#app .brand h1{font-size:21px}#app #navigation a{padding:8px 4px;font-size:12px}#app #page-title{font-size:23px}.ch-dash-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#app .ch-dash-kpi{min-height:108px;padding:11px 7px}.ch-dash-kpi:last-child{grid-column:1/-1}.ch-dash-kpi strong{font-size:26px}.ch-dash-columns,.ch-dash-two{grid-template-columns:minmax(0,1fr)}#app .ch-dash-panel{padding:14px}.ch-dash-chart{gap:3px}.ch-dash-day{padding:2px}.ch-dash-track{height:90px}.ch-dash-chart-value{font-size:10px}.ch-dash-event{flex-wrap:wrap}.ch-dash-event-time{flex-basis:auto}.ch-dash-event .ch-dash-state{display:none}}
`;
style.textContent += `
#app .ch-month8{display:grid;grid-template-columns:34px repeat(7,minmax(0,1fr))}
.ch-month-labels>div{text-align:center;padding:9px 2px;color:var(--muted);font-size:12px}
#app .ch-month8 .ch-cell{border-top:1px solid var(--border);border-right:1px solid var(--border);min-height:120px}
#app .ch-month8 .ch-cell:nth-child(8n){border-right:0}
.ch-week-number{font:inherit;font-size:11px;color:var(--muted);background:var(--background);border:0;border-top:1px solid var(--border);border-right:1px solid var(--border);cursor:pointer}
.ch-week-number:hover{color:var(--accent)}
#app .ch-cell.weekend:not(.is-today){background:color-mix(in srgb,var(--background) 60%,var(--surface))}
#app .ch-cell.other{opacity:.63}
.ch-year-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;padding:16px}
.ch-year-month{border:1px solid var(--border);border-radius:10px;padding:13px;min-width:0;background:var(--surface)}
.ch-year-title{display:block;width:100%;border:0;background:transparent;color:var(--text);font:inherit;font-weight:700;font-size:15px;text-align:center;text-transform:capitalize;padding:7px;cursor:pointer;margin-bottom:5px}
.ch-year-title:hover{color:var(--accent)}
.ch-year-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center;align-items:center}
.ch-ylabel{font-size:10px;color:var(--muted);padding:4px 0}
.ch-year-day{height:30px;position:relative;display:grid;place-items:center;min-width:0;border:0;border-radius:6px;color:var(--text);background:transparent;font:inherit;font-size:12px;cursor:pointer}
.ch-year-day:hover{background:var(--background)}
.ch-year-day.has-event{font-weight:750;background:color-mix(in srgb,var(--accent) 10%,var(--surface))}
.ch-year-day.has-event span{position:absolute;bottom:2px;left:calc(50% - 2px);height:4px;width:4px;border-radius:50%;background:var(--accent)}
.ch-year-day.is-today{background:#368b78;color:#fff}
.ch-year-day.is-today span{background:#fff}
.ch-jump{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted)}
.ch-jump .ch-input{width:auto;padding:6px}
[data-drag-event]{cursor:grab}
[data-drag-event]:active{cursor:grabbing}
.ch-drop-active{outline:2px solid #368b78!important;outline-offset:-2px;background-color:color-mix(in srgb,var(--accent) 14%,var(--surface))!important}
.ch-agenda-note{font-size:11px;color:var(--muted);padding:9px 14px;border-top:1px solid var(--border);text-align:center}
@media(max-width:1100px){.ch-year-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:760px){.ch-year-grid{grid-template-columns:repeat(2,minmax(0,1fr));padding:8px;gap:8px}.ch-year-month{padding:7px}.ch-year-day{height:25px;font-size:11px}.ch-year-days{gap:1px}#app .ch-month8{grid-template-columns:23px repeat(7,minmax(0,1fr))}#app .ch-month8 .ch-cell{min-height:82px;padding:2px}.ch-month-labels>div{font-size:10px}.ch-week-number{font-size:10px}}
@media(max-width:350px){.ch-year-grid{grid-template-columns:1fr}}
`;
style.textContent += `
.ch-public{display:block;color:#9d442d;background:#fbeee6;border-left:3px solid #d88a55;border-radius:4px;padding:3px 4px;margin:2px 0;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-public.school{background:#e8eefc;color:#405b8a;border-color:#7893c3}
body.ch-dark .ch-public{background:#50362b;color:#f8cfb3}body.ch-dark .ch-public.school{background:#263c59;color:#bfd0fa}
.ch-year-day.has-public{box-shadow:inset 0 -2px #d88a55}
.ch-extra-controls{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.ch-extra-controls label{font-size:12px;color:var(--muted)}
.ch-week-days{display:flex;flex-wrap:wrap;gap:6px;grid-column:1/-1}
.ch-week-days label{display:flex;gap:4px;align-items:center;font-size:12px;border:1px solid var(--border);border-radius:6px;padding:5px}
.ch-report{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.ch-data-info a{color:var(--accent)}
@media print{#app .sidebar,#app .header,#app .ch-btn,#app .ch-report,#notification-container,#modal-container{display:none!important}#app .workspace{padding:0!important;max-width:none!important}.card{break-inside:avoid;box-shadow:none}.ch-stack{gap:10px}body{background:white!important;color:black!important}.ch-bar{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
`;
document.head.append(style);
const cal = id => db.calendars.find(c=>c.id===id)||{name:"Autre",color:"#82939b",visible:true};
const btn = (label,action,attrs="",kind="") => '<button type="button" class="ch-btn '+kind+'" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const stat = (label,value) => '<article class="card ch-stat"><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span></article>';
const empty = text => '<div class="ch-empty">'+esc(text)+'</div>';
const dot = id => '<span class="ch-dot" style="--event-color:'+safeColor(cal(id).color)+'"></span>';
const idAttr = id => 'data-id="'+esc(id)+'"';
const opt = (value,label,selectedValue) => '<option value="'+esc(value)+'" '+(value===selectedValue?"selected":"")+'>'+esc(label)+'</option>';

function notify(message){
    let el=$("chronery-toast");
    if(!el){el=document.createElement("div");el.id="chronery-toast";el.setAttribute("role","status");$("notification-container").append(el);}
    el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4000);
}
function range(){
    if(view==="year")return [new Date(selected.getFullYear(),0,1),new Date(selected.getFullYear()+1,0,1)];
    if(view==="day")return [day(selected),addDays(day(selected),1)];
    if(view==="week")return [weekStart(selected),addDays(weekStart(selected),7)];
    if(view==="list")return [day(selected),addDays(day(selected),30)];
    return [monthStart(selected),monthEnd(selected)];
}
function dayNumber(d){return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;}
/* Calcul des occurrences récurrentes, heures locales, fin exclusive. */
/* Calendriers publics : indépendants des rendez-vous personnels. */
const SCHOOL_SOURCE="https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records";
const SCHOOL_INFO="https://www.service-public.gouv.fr/particuliers/vosdroits/F31952";
const schoolFallback=[
 ["2026-10-17","2026-11-02","Toussaint","ABC"],["2026-12-19","2027-01-04","Noël","ABC"],
 ["2027-02-13","2027-03-01","Hiver","A"],["2027-02-20","2027-03-08","Hiver","B"],["2027-02-06","2027-02-22","Hiver","C"],
 ["2027-04-10","2027-04-26","Printemps","A"],["2027-04-17","2027-05-03","Printemps","B"],["2027-04-03","2027-04-19","Printemps","C"],
 ["2027-05-07","2027-05-08","Pont de l’Ascension","ABC"],["2027-07-03","2027-09-02","Été","ABC"],
 ["2027-10-23","2027-11-08","Toussaint","ABC"],["2027-12-18","2028-01-03","Noël","ABC"],
 ["2028-02-19","2028-03-06","Hiver","A"],["2028-02-05","2028-02-21","Hiver","B"],["2028-02-12","2028-02-28","Hiver","C"],
 ["2028-04-22","2028-05-09","Printemps","A"],["2028-04-08","2028-04-24","Printemps","B"],["2028-04-15","2028-05-02","Printemps","C"],
 ["2028-05-26","2028-05-28","Pont de l’Ascension","ABC"]
];
/* Dates de Pâques grégorien (algorithme de Meeus/Jones/Butcher). */
function easter(y){
    const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),dayNum=(h+l-7*m+114)%31+1;
    return new Date(y,month-1,dayNum);
}
const holidayCache=new Map();
function holidays(y){
    if(holidayCache.has(y))return holidayCache.get(y);
    const out=new Map([["01-01","Jour de l’an"],["05-01","Fête du Travail"],["05-08","Victoire 1945"],["07-14","Fête nationale"],["08-15","Assomption"],["11-01","Toussaint"],["11-11","Armistice"],["12-25","Noël"]].map(([d,n])=>[y+"-"+d,n]));
    const p=easter(y);[[1,"Lundi de Pâques"],[39,"Ascension"],[50,"Lundi de Pentecôte"]].forEach(([n,t])=>out.set(dk(addDays(p,n)),t));holidayCache.set(y,out);return out;
}
let schoolCache={},schoolLoading=new Set(),schoolAttempt=new Set();
try{schoolCache=JSON.parse(localStorage.getItem("chronery.school-cache")||"{}");if(!schoolCache||typeof schoolCache!=="object")schoolCache={};}catch{}
const schoolZone=()=>db.settings.schoolZone??"A";
function schoolRows(d){
    const zone=schoolZone();if(zone==="none")return [];
    const key=dk(d),year=d.getMonth()>=8?d.getFullYear():d.getFullYear()-1,rows=[];
    for(const sy of [year-1,year,year+1]){
        for(const z of (zone==="ABC"?["A","B","C"]:[zone])){
            const cached=schoolCache[sy+"-"+z];
            if(cached?.rows?.length){rows.push(...cached.rows.filter(r=>r[0]<=key&&r[1]>key).map(r=>[r[2],z]));}
            else rows.push(...schoolFallback.filter(r=>(Number(r[0].slice(0,4))-(Number(r[0].slice(5,7))<9?1:0))===sy&&r[0]<=key&&r[1]>key&&r[3].includes(z)).map(r=>[r[2],z]));
        }
    }
    const grouped=new Map();for(const [n,z] of rows){let name=n.replace(/^Vacances (de la |de |d['’]|des )?/i,"");if(!grouped.has(name))grouped.set(name,new Set());grouped.get(name).add(z);}
    return [...grouped].map(([n,z])=>({type:"school",title:(/^pont/i.test(n)?n:"Vacances · "+n)+" ("+[...z].sort().join(", ")+")"}));
}
function publicLabels(d){
    const out=[];if(db.settings.publicHolidays!==false){const title=holidays(d.getFullYear()).get(dk(d));if(title)out.push({type:"holiday",title});}
    return out.concat(schoolRows(d),schoolZone()!=="none"&&dk(d)==="2028-07-04"?[{type:"school",title:"Début des vacances d’été"}]:[]);
}
function publicChips(d){return publicLabels(d).map(e=>'<span class="ch-public '+e.type+'" title="'+esc(e.title)+'">'+esc(e.title)+'</span>').join("");}
function schoolParisDate(s){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(s));const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return o.year+"-"+o.month+"-"+o.day;}
async function refreshSchool(year,force=false){
    if(!db||schoolZone()==="none"||typeof fetch!=="function")return;
    if(typeof navigator!=="undefined"&&navigator.onLine===false)return;
    let changed=false;const zones=schoolZone()==="ABC"?["A","B","C"]:[schoolZone()];
    for(const sy of [year-1,year]){
      for(const z of zones){
        const id=sy+"-"+z,stored=schoolCache[id];
        if(schoolLoading.has(id)||(!force&&(schoolAttempt.has(id)||(stored&&Date.now()-stored.at<7*86400000))))continue;
        schoolLoading.add(id);schoolAttempt.add(id);
        try{
            const rows=[];let offset=0;
            do{
                const url=new URL(SCHOOL_SOURCE);url.searchParams.set("where",'annee_scolaire = "'+sy+'-'+(sy+1)+'" AND zones = "Zone '+z+'"');url.searchParams.set("limit","100");url.searchParams.set("offset",String(offset));
                const response=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error("API indisponible");
                const data=await response.json();if(!Array.isArray(data.results))throw Error("Réponse invalide");
                for(const r of data.results){
                    if(!r.start_date||!r.end_date||!r.description||/enseignant/i.test(r.population||"")||/rentrée|prérentrée/i.test(r.description))continue;
                    const x=[schoolParisDate(r.start_date),schoolParisDate(r.end_date),r.description];if(x[0]<x[1]&&!rows.some(v=>v.join("|")===x.join("|")))rows.push(x);
                }
                offset+=data.results.length;if(data.results.length<100||offset>=data.total_count||offset>=1000)break;
            }while(true);
            if(rows.length){changed=true;schoolCache[id]={at:Date.now(),rows};try{localStorage.setItem("chronery.school-cache",JSON.stringify(schoolCache));}catch{}}
        }catch(error){console.warn("Calendrier scolaire :",error.message);}
        finally{schoolLoading.delete(id);}
      }
    }
    if(changed&&current==="agenda"&&!$("ch-dialog")&&!dragId)render();
}

function repeatMatches(ev,d,s,ignoreExclusions=false){
    const step=Math.max(1,Math.min(365,Math.floor(Number(ev.repeatInterval)||1)));
    const diff=dayNumber(d)-dayNumber(s);
    if(diff<0)return false;
    if(ev.repeatUntil&&dk(d)>ev.repeatUntil)return false;
    if(!ignoreExclusions&&Array.isArray(ev.repeatExclusions)&&ev.repeatExclusions.includes(dk(d)))return false;
    if(diff===0)return true;
    if(ev.repeat==="daily")return diff%step===0;
    if(ev.repeat==="weekly"){
        const days=Array.isArray(ev.repeatDays)&&ev.repeatDays.length?ev.repeatDays:[s.getDay()];
        return days.includes(d.getDay())&&Math.floor((dayNumber(weekStart(d))-dayNumber(weekStart(s)))/7)%step===0;
    }
    const monthDiff=(d.getFullYear()-s.getFullYear())*12+d.getMonth()-s.getMonth();
    if(ev.repeat==="monthly")return monthDiff%step===0&&d.getDate()===s.getDate();
    if(ev.repeat==="yearly")return (d.getFullYear()-s.getFullYear())%step===0&&d.getMonth()===s.getMonth()&&d.getDate()===s.getDate();
    return false;
}
function occurrences(start,end,filtered=false){
    const out=[];
    for(const ev of db.events){
        if(filtered&&(cal(ev.calendarId).visible===false||(calendarFilter&&ev.calendarId!==calendarFilter)||!matches(ev)))continue;
        const s=date(ev.start),e=date(ev.end);
        if(!Number.isFinite(+s)||!Number.isFinite(+e)||e<=s)continue;
        const push=(a,b)=>{if(a<end&&b>start)out.push({...ev,occStart:a,occEnd:b});};
        if(!["daily","weekly","monthly","yearly"].includes(ev.repeat)){push(s,e);continue;}
        const spanDays=dayNumber(e)-dayNumber(s);
        const maxCount=Math.max(0,Number(ev.repeatCount)||0);let seen=0;
        const first=maxCount?day(s):addDays(day(start),-Math.max(1,spanDays+1));
        for(const d of listDays(first,end)){
            if(!repeatMatches(ev,d,s,true))continue;
            seen++;if(maxCount&&seen>maxCount)break;
            if(Array.isArray(ev.repeatExclusions)&&ev.repeatExclusions.includes(dk(d)))continue;
            const a=new Date(d.getFullYear(),d.getMonth(),d.getDate(),s.getHours(),s.getMinutes(),s.getSeconds());
            const b=new Date(d.getFullYear(),d.getMonth(),d.getDate()+spanDays,e.getHours(),e.getMinutes(),e.getSeconds());
            if(b>a)push(a,b);
        }
    }
    return out.sort((a,b)=>a.occStart-b.occStart||String(a.title).localeCompare(String(b.title)));
}

function matches(i){return !query||[i.title,i.notes,i.location,cal(i.calendarId).name].join(" ").toLowerCase().includes(query);}
function duration(occ,start,end){
    return occ.filter(e=>!e.allDay).reduce((sum,e)=>sum+Math.max(0,Math.min(+end,+e.occEnd)-Math.max(+start,+e.occStart)),0);
}
function eventLine(e){
    return '<div class="ch-line">'+dot(e.calendarId)+'<div class="ch-grow"><strong>'+esc(e.title)+'</strong><div class="ch-muted">'+esc(fmt(e.occStart,{weekday:"short",day:"numeric",month:"short"})+" · "+(e.allDay?"Journée entière":time(e.occStart)+" – "+time(e.occEnd)))+'</div></div>'+btn("Modifier","edit-event",idAttr(e.id),"small")+'</div>';
}
function taskLine(t,withPlan=false){
    return '<div class="ch-line"><input class="ch-check" type="checkbox" aria-label="Terminer '+esc(t.title)+'" data-toggle-task="'+esc(t.id)+'" '+(t.completed?"checked":"")+'><div class="ch-grow"><strong class="'+(t.completed?"ch-done":"")+'">'+esc(t.title)+'</strong><div class="ch-muted '+(!t.completed&&t.dueDate&&t.dueDate<dk(today())?"ch-past":"")+'">'+esc((t.dueDate?fmt(fromKey(t.dueDate),{day:"numeric",month:"long",year:"numeric"}):"Sans échéance")+" · Priorité "+(pri[t.priority]||"Normale")+" · "+(Number(t.estimateMinutes)||60)+" min")+'</div></div>'+(withPlan&&!t.completed?btn("Planifier","plan-task",idAttr(t.id),"small"):"")+btn("Modifier","edit-task",idAttr(t.id),"small")+'</div>';
}
let dashboardWeekOffset=0;
function renderHome(){
    const a=day(today()),b=addDays(a,1),now=today();
    const occ=occurrences(a,b),upcoming=occurrences(b,addDays(a,31)).slice(0,5);
    const tasks=db.tasks.filter(t=>!t.completed).sort((a,b)=>(a.dueDate||"9999").localeCompare(b.dueDate||"9999")||({high:0,normal:1,low:2}[a.priority]??1)-({high:0,normal:1,low:2}[b.priority]??1));
    const overdue=tasks.filter(t=>t.dueDate&&t.dueDate<dk(a)),dueToday=tasks.filter(t=>t.dueDate===dk(a));
    const complete=db.tasks.filter(t=>t.completed).length;
    const completion=db.tasks.length?Math.round(complete/db.tasks.length*100):null;
    const priorityTasks=tasks.filter(t=>t.dueDate&&t.dueDate<=dk(a)||t.priority==="high");
    const wa=addDays(weekStart(a),dashboardWeekOffset*7),wb=addDays(wa,7),wOcc=occurrences(wa,wb);
    const daily=listDays(wa,wb).map(d=>({d,ms:duration(wOcc,d,addDays(d,1))}));
    const maximum=Math.max(3600000,Math.ceil(Math.max(...daily.map(x=>x.ms))/3600000)*3600000);
    const weekMs=duration(wOcc,wa,wb);
    const byCalendar=db.calendars.map(c=>({name:c.name,color:safeColor(c.color),ms:duration(wOcc.filter(e=>e.calendarId===c.id),wa,wb)}));
    const unknown=duration(wOcc.filter(e=>!db.calendars.some(c=>c.id===e.calendarId)),wa,wb);
    if(unknown)byCalendar.push({name:"Autre",color:"#82939b",ms:unknown});
    const metric=(label,value,detail,kind="")=>'<article class="card ch-dash-kpi '+kind+'"><span class="ch-dash-label">'+esc(label)+'</span><strong>'+esc(value)+'</strong><span class="ch-dash-detail">'+esc(detail)+'</span></article>';
    const heading=(title,action="",sub="")=>'<div class="ch-dash-panel-head"><div><h3>'+esc(title)+'</h3>'+(sub?'<p class="ch-muted">'+esc(sub)+'</p>':"")+'</div>'+action+'</div>';
    const todayLine=e=>{
        const state=e.occEnd<=now?"Terminé":e.occStart<=now?"En cours":"À venir";
        const detail=e.allDay?"Journée entière":time(new Date(Math.max(+a,+e.occStart)))+" – "+(e.occEnd>=b?"24:00":time(e.occEnd));
        return '<div class="ch-dash-event"><div class="ch-dash-event-time">'+esc(detail)+'</div>'+dot(e.calendarId)+'<div class="ch-grow"><strong>'+esc(e.title)+'</strong><div class="ch-muted">'+esc(cal(e.calendarId).name)+(e.location?" · "+esc(e.location):"")+'</div></div><span class="ch-dash-state '+(state==="En cours"?"running":"")+'">'+state+'</span>'+btn("Ouvrir","edit-event",idAttr(e.id),"small")+'</div>';
    };
    const objectiveRows=db.objectives.slice().sort((a,b)=>Number(a.progress>=100)-Number(b.progress>=100)||(a.dueDate||"9999").localeCompare(b.dueDate||"9999")).slice(0,5).map(o=>{
        const progress=Math.max(0,Math.min(100,Number(o.progress)||0));
        return '<div class="ch-dash-objective"><div class="ch-row ch-between"><strong>'+esc(o.title)+'</strong><span class="ch-dash-state">'+progress+' %</span></div><div class="ch-bar"><span style="width:'+progress+'%"></span></div><div class="ch-row ch-between"><span class="ch-muted">'+esc(o.dueDate?fmt(fromKey(o.dueDate),{day:"numeric",month:"short",year:"numeric"}):"Sans échéance")+'</span>'+btn("Modifier","edit-objective",idAttr(o.id),"small")+'</div></div>';
    }).join("");
    return '<div class="ch-dashboard-pro">'+
      '<div class="ch-dash-actions">'+btn("+ Nouvel événement","new-event","","primary")+btn("+ Nouvelle tâche","new-task")+btn("+ Nouvel objectif","new-objective")+'</div>'+(publicLabels(a).length?'<div class="ch-row" style="justify-content:center">'+publicChips(a)+'</div>':'')+
      '<div class="ch-dash-kpis">'+
        metric("Événements aujourd’hui",occ.length,occ.filter(e=>e.occEnd<=now).length+" écoulé(s)")+
        metric("Temps planifié aujourd’hui",hours(duration(occ,a,b)),"Hors journées entières")+
        metric("Tâches en attente",tasks.length,dueToday.length+" à échéance aujourd’hui")+
        metric("Échéances dépassées",overdue.length,overdue.length?"À traiter en priorité":"Aucun retard",overdue.length?"alert":"")+
        metric("Taux de réalisation",completion===null?"—":completion+" %",complete+" / "+db.tasks.length+" tâches terminées")+
      '</div>'+
      '<div class="ch-dash-columns">'+
        '<section class="card ch-dash-panel ch-dash-wide">'+heading("Charge hebdomadaire",'<div class="ch-row ch-dash-week-nav">'+btn("‹","home-week-prev",'aria-label="Semaine précédente"',"small")+btn("Cette semaine","home-week-today","","small")+btn("›","home-week-next",'aria-label="Semaine suivante"',"small")+'</div>','Du '+fmt(wa,{day:"numeric",month:"long"})+' au '+fmt(addDays(wb,-1),{day:"numeric",month:"long",year:"numeric"}))+
          '<div class="ch-dash-week-total"><strong>'+esc(hours(weekMs))+'</strong><span>'+wOcc.length+' événement(s) sur la semaine</span></div>'+
          '<div class="ch-dash-chart" role="group" aria-label="Temps planifié par jour">'+daily.map(x=>'<button type="button" class="ch-dash-day '+(dk(x.d)===dk(a)?"current":"")+'" data-action="home-open-day" data-date="'+dk(x.d)+'" aria-label="'+esc(fmt(x.d,{weekday:"long",day:"numeric",month:"long"})+", "+hours(x.ms))+'"><span class="ch-dash-chart-value">'+esc(hours(x.ms))+'</span><div class="ch-dash-track"><span style="height:'+(x.ms/maximum*100)+'%"></span></div><span class="ch-dash-dayname">'+esc(fmt(x.d,{weekday:"short"}))+'</span><small>'+x.d.getDate()+'</small></button>').join("")+'</div>'+
          '<p class="ch-muted ch-dash-note">Durées cumulées, chevauchements compris.</p></section>'+
        '<section class="card ch-dash-panel">'+heading("Répartition de la semaine",btn("Statistiques","goto",'data-page="statistiques"',"small"))+
          (weekMs?byCalendar.filter(x=>x.ms>0).sort((a,b)=>b.ms-a.ms).map(c=>'<div class="ch-dash-allocation"><div class="ch-row ch-between"><span><span class="ch-dot" style="--event-color:'+c.color+'"></span> '+esc(c.name)+'</span><strong>'+esc(hours(c.ms))+'</strong></div><div class="ch-bar"><span style="--event-color:'+c.color+';width:'+(c.ms/weekMs*100)+'%"></span></div></div>').join(""):empty("Aucune durée planifiée cette semaine."))+
          '<div class="ch-dash-divider"></div><div class="ch-row ch-between"><strong>Objectifs atteints</strong><strong>'+db.objectives.filter(o=>Number(o.progress)>=100).length+' / '+db.objectives.length+'</strong></div><div class="ch-bar"><span style="width:'+(db.objectives.length?db.objectives.filter(o=>Number(o.progress)>=100).length/db.objectives.length*100:0)+'%"></span></div></section>'+
      '</div>'+
      '<div class="ch-dash-columns">'+
        '<section class="card ch-dash-panel ch-dash-wide">'+heading("Votre programme du jour",btn("Voir la journée","home-open-day",'data-date="'+dk(a)+'"',"small"),fmt(a,{weekday:"long",day:"numeric",month:"long"}))+
          (occ.length?occ.map(todayLine).join(""):empty("Aucun événement prévu aujourd’hui."))+
        '</section>'+
        '<section class="card ch-dash-panel">'+heading("Priorités et échéances",btn("Toutes les tâches","goto",'data-page="taches"',"small"))+
          (priorityTasks.length?priorityTasks.slice(0,5).map(t=>taskLine(t,true)).join(""):empty("Aucune tâche urgente ou prioritaire."))+
        '</section>'+
      '</div>'+
      '<div class="ch-dash-two">'+
        '<section class="card ch-dash-panel">'+heading("Prochains événements",btn("Agenda","goto",'data-page="agenda"',"small"),"30 prochains jours")+
          (upcoming.length?upcoming.map(eventLine).join(""):empty("Aucun événement à venir."))+
        '</section>'+
        '<section class="card ch-dash-panel">'+heading("Suivi des objectifs",btn("Planification","goto",'data-page="planification"',"small"))+
          (objectiveRows||empty("Aucun objectif enregistré."))+
        '</section>'+
      '</div></div>';
}

function isoWeek(d){
    const u=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
    u.setUTCDate(u.getUTCDate()+4-(u.getUTCDay()||7));
    const first=new Date(Date.UTC(u.getUTCFullYear(),0,1));
    return Math.ceil(((u-first)/86400000+1)/7);
}
function canDrag(e){return !["daily","weekly","monthly","yearly"].includes(e.repeat);}
function dragAttributes(e){
    return canDrag(e)?' draggable="true" data-drag-event="'+esc(e.id)+'"':'';
}
function periodTitle(){
    const [a,b]=range();
    return view==="year"?String(a.getFullYear()):view==="month"?fmt(a,{month:"long",year:"numeric"}):view==="day"?fmt(a,{weekday:"long",day:"numeric",month:"long",year:"numeric"}):(view==="week"?"Semaine "+isoWeek(a)+" · ":"")+fmt(a,{day:"numeric",month:"short"})+" – "+fmt(addDays(b,-1),{day:"numeric",month:"short",year:"numeric"});
}
function eventChip(e){
    return '<button type="button" class="ch-event" data-action="edit-event" '+idAttr(e.id)+dragAttributes(e)+' style="--event-color:'+safeColor(cal(e.calendarId).color)+'" title="'+esc(e.title)+'">'+esc((e.allDay?"":time(e.occStart)+" · ")+e.title)+(canDrag(e)?"":" ↻")+'</button>';
}
function renderMonth(){
    const first=monthStart(selected),a=weekStart(first),end=monthEnd(selected),last=addDays(weekStart(addDays(end,-1)),7),occ=occurrences(a,last,true);
    const dates=listDays(a,last);
    let html='<div class="ch-month8 ch-month-labels"><div>Sem.</div>'+weekdays.map(x=>'<div>'+x+'</div>').join("")+'</div><div class="ch-month8">';
    dates.forEach((d,i)=>{
        if(i%7===0)html+='<button type="button" class="ch-week-number" data-action="open-week" data-date="'+dk(d)+'" aria-label="Ouvrir la semaine '+isoWeek(d)+'">'+isoWeek(d)+'</button>';
        const next=addDays(d,1),events=occ.filter(e=>e.occStart<next&&e.occEnd>d),k=dk(d);
        html+='<div class="ch-cell '+(d.getMonth()!==selected.getMonth()?"other ":"")+((d.getDay()===0||d.getDay()===6)?"weekend ":"")+(k===dk(today())?"is-today":"")+'" data-drop-date="'+k+'"><div class="ch-row ch-between" style="gap:0"><button class="ch-day-num" data-action="open-day" data-date="'+k+'">'+d.getDate()+'</button><button class="ch-add-day" type="button" data-action="new-event-day" data-date="'+k+'" aria-label="Ajouter un événement le '+k+'">+</button></div>'+publicChips(d)+events.slice(0,3).map(eventChip).join("")+(events.length>3?btn("+"+(events.length-3),"open-day",'data-date="'+k+'"',"small"):"")+'</div>';
    });
    return html+'</div>';
}
function renderYear(){
    const y=selected.getFullYear(),a=new Date(y,0,1),b=new Date(y+1,0,1),events=occurrences(a,b,true);
    const counts=new Map();
    for(const d of listDays(a,b)){
        const end=addDays(d,1);counts.set(dk(d),events.filter(e=>e.occStart<end&&e.occEnd>d).length);
    }
    return '<div class="ch-year-grid">'+Array.from({length:12},(_,m)=>{
        const start=new Date(y,m,1),end=new Date(y,m+1,1),days=listDays(start,end),offset=(start.getDay()+6)%7;
        return '<article class="ch-year-month"><button class="ch-year-title" type="button" data-action="open-month" data-date="'+dk(start)+'">'+esc(fmt(start,{month:"long"}))+'</button><div class="ch-year-days">'+weekdays.map(w=>'<span class="ch-ylabel">'+w.slice(0,1)+'</span>').join("")+Array(offset).fill('<span></span>').join("")+days.map(d=>{
            const k=dk(d),n=counts.get(k),active=k===dk(today());
            return '<button type="button" data-action="open-day" data-date="'+k+'" class="ch-year-day '+(active?"is-today ":"")+(n?"has-event ":"")+(publicLabels(d).length?"has-public":"")+'" aria-label="'+esc(fmt(d,{weekday:"long",day:"numeric",month:"long"})+", "+n+" événement(s)"+(publicLabels(d).length?", "+publicLabels(d).map(e=>e.title).join(", "):""))+'" title="'+n+' événement(s)">'+d.getDate()+(n?'<span></span>':"")+'</button>';
        }).join("")+'</div></article>';
    }).join("")+'</div>';
}

function renderTime(){
    const [a,b]=range(),days=listDays(a,b),occ=occurrences(a,b,true),n=days.length;
    return '<div class="ch-scroll" id="ch-time-scroll" style="--days:'+n+';--minwidth:'+(n===1?260:54+116*n)+'px"><div class="ch-time-head"><div></div>'+days.map(d=>'<div><strong>'+esc(fmt(d,{weekday:"short",day:"numeric"}))+'</strong>'+publicChips(d)+occ.filter(e=>e.allDay&&e.occStart<addDays(d,1)&&e.occEnd>d).map(eventChip).join("")+'</div>').join("")+'</div><div class="ch-time-grid"><div class="ch-time-side">'+Array.from({length:24},(_,i)=>'<div class="ch-hour" style="top:'+(i*48)+'px">'+pad(i)+':00</div>').join("")+'</div>'+days.map(d=>{
        const next=addDays(d,1),events=occ.filter(e=>!e.allDay&&e.occStart<next&&e.occEnd>d).map(e=>({...e,startM:e.occStart<d?0:e.occStart.getHours()*60+e.occStart.getMinutes(),endM:e.occEnd>=next?1440:e.occEnd.getHours()*60+e.occEnd.getMinutes()}));
        const groups=[];for(const e of events){const g=groups.at(-1);if(!g||e.startM>=g.end)groups.push({end:e.endM,items:[e]});else{g.end=Math.max(g.end,e.endM);g.items.push(e);}}
        return '<div class="ch-daycol" data-timeline="'+dk(d)+'">'+groups.map(g=>g.items.map((e,j)=>'<button type="button" class="ch-block" data-action="edit-event" '+idAttr(e.id)+dragAttributes(e)+' style="--event-color:'+safeColor(cal(e.calendarId).color)+';top:'+(e.startM*.8)+'px;height:'+Math.max(16,(e.endM-e.startM)*.8)+'px;left:calc('+(j*100/g.items.length)+'% + 2px);width:calc('+(100/g.items.length)+'% - 4px)" title="'+esc(e.title)+'">'+esc(time(e.occStart)+" · "+e.title)+'</button>').join("")).join("")+'</div>';
    }).join("")+'</div></div>';
}
function renderList(){
    const [a,b]=range(),occ=occurrences(a,b,true);
    return '<div style="padding:15px">'+listDays(a,b).map(d=>{const es=occ.filter(e=>e.occStart<addDays(d,1)&&e.occEnd>d),pub=publicChips(d);return es.length||pub?'<div class="ch-list-day">'+esc(fmt(d,{weekday:"long",day:"numeric",month:"long"}))+'</div>'+pub+es.map(eventLine).join(""):"";}).join("")+(occ.length?"":empty("Aucun événement personnel sur cette période."))+'</div>';
}
function renderAgenda(){
    const [a,b]=range(),occ=occurrences(a,b,true);
    return '<div class="ch-stack"><div class="ch-row ch-between"><div class="ch-row"><select class="ch-select ch-filter" id="ch-calendar-filter" aria-label="Calendrier">'+opt("","Tous les calendriers",calendarFilter)+db.calendars.map(c=>opt(c.id,c.name,calendarFilter)).join("")+'</select><input id="ch-search" class="ch-input ch-search" placeholder="Rechercher un événement…" value="'+esc(query)+'"></div>'+btn("+ Nouvel événement","new-event","","primary")+'</div><div class="ch-grid">'+stat("Événements sur la période",occ.length)+stat("Temps planifié",hours(duration(occ,a,b)))+stat("Journées entières",occ.filter(e=>e.allDay).length)+stat("Tâches à terminer",db.tasks.filter(t=>!t.completed).length)+'</div><section class="card ch-cal"><div class="ch-calendar-toolbar ch-row ch-between"><div class="ch-row"><span class="ch-period">'+esc(periodTitle())+'</span>'+btn("‹","previous")+btn("Aujourd’hui","today")+btn("›","next")+'<label class="ch-jump">Aller au<input type="date" id="ch-goto-date" class="ch-input" value="'+dk(selected)+'" aria-label="Aller à une date"></label></div><div class="ch-row">'+[["day","Jour"],["week","Semaine"],["month","Mois"],["year","Année"],["list","Liste"]].map(([v,l])=>btn(l,"view",'data-view="'+v+'"',v===view?"selected":"")).join("")+'</div></div>'+(view==="year"?renderYear():view==="month"?renderMonth():view==="list"?renderList():renderTime())+'<div class="ch-agenda-note">Jours fériés en orange, vacances scolaires en bleu (repères publics, non comptés dans vos statistiques). Glisser-déposer : événements non récurrents sur ordinateur.</div></section></div>';
}
function renderTasks(){
    const tasks=db.tasks.filter(t=>(taskFilter==="all"||(taskFilter==="done"?t.completed:!t.completed))&&(!query||t.title.toLowerCase().includes(query))).sort((a,b)=>Number(!!a.completed)-Number(!!b.completed)||(a.dueDate||"9999").localeCompare(b.dueDate||"9999"));
    return '<div class="ch-stack"><div class="ch-row ch-between"><div class="ch-row">'+[["open","À faire"],["done","Terminées"],["all","Toutes"]].map(([v,l])=>btn(l,"task-filter",'data-filter="'+v+'"',v===taskFilter?"selected":"")).join("")+'<input id="ch-search" class="ch-input ch-search" value="'+esc(query)+'" placeholder="Rechercher une tâche…"></div>'+btn("+ Nouvelle tâche","new-task","","primary")+'</div><div class="ch-grid">'+stat("À faire",db.tasks.filter(t=>!t.completed).length)+stat("Terminées",db.tasks.filter(t=>t.completed).length)+stat("En retard",db.tasks.filter(t=>!t.completed&&t.dueDate&&t.dueDate<dk(today())).length)+stat("Priorité haute",db.tasks.filter(t=>!t.completed&&t.priority==="high").length)+'</div><section class="card"><h3>Liste des tâches</h3>'+(tasks.length?tasks.map(t=>taskLine(t,true)).join(""):empty("Aucune tâche dans cette liste."))+'</section></div>';
}
function renderPlanningBase(){
    const a=weekStart(today()),b=addDays(a,7),occ=occurrences(a,b),tasks=db.tasks.filter(t=>!t.completed),objectives=db.objectives;
    return '<div class="ch-stack"><div class="ch-row ch-between"><h2 class="ch-heading">Organiser la semaine</h2>'+btn("+ Nouvel objectif","new-objective","","primary")+'</div><div class="ch-grid">'+stat("Temps prévu cette semaine",hours(duration(occ,a,b)))+stat("Événements",occ.length)+stat("Tâches non terminées",tasks.length)+stat("Objectifs atteints",objectives.filter(o=>Number(o.progress)>=100).length)+'</div><div class="ch-two"><article class="card"><h3>Objectifs</h3>'+(objectives.length?objectives.map(o=>'<div class="ch-line"><div class="ch-grow"><strong>'+esc(o.title)+'</strong><div class="ch-muted">'+esc(o.dueDate?fmt(fromKey(o.dueDate),{day:"numeric",month:"long"}):"Sans échéance")+' · '+Math.min(100,Math.max(0,Number(o.progress)||0))+' %</div><div class="ch-bar" style="margin-top:7px"><span style="width:'+Math.min(100,Math.max(0,Number(o.progress)||0))+'%"></span></div></div>'+btn("Modifier","edit-objective",idAttr(o.id),"small")+'</div>').join(""):empty("Aucun objectif enregistré."))+'</article><article class="card"><h3>Tâches à planifier</h3>'+(tasks.length?tasks.map(t=>taskLine(t,true)).join(""):empty("Toutes vos tâches sont terminées."))+'</article></div><article class="card"><h3>Charge de la semaine</h3>'+listDays(a,b).map(d=>{const next=addDays(d,1),ms=duration(occ,d,next);return '<div class="ch-line"><div style="width:100px">'+esc(fmt(d,{weekday:"long",day:"numeric"}))+'</div><div class="ch-grow"><div class="ch-bar"><span style="width:'+Math.min(100,ms/28800000*100)+'%"></span></div></div><strong>'+esc(hours(ms))+'</strong></div>';}).join("")+'<div class="ch-muted">Barre pleine = 8 heures planifiées (repère visuel).</div></article></div>';
}
function renderStatsBase(){
    const a=monthStart(statsMonth),b=monthEnd(a),occ=occurrences(a,b),total=duration(occ,a,b);
    const groups=db.calendars.concat(db.events.some(e=>!db.calendars.some(c=>c.id===e.calendarId))?[{id:"__unknown",name:"Autre",color:"#82939b"}]:[]);
    return '<div class="ch-stack"><div class="ch-row ch-between"><span class="ch-period">'+esc(fmt(a,{month:"long",year:"numeric"}))+'</span><div class="ch-row">'+btn("‹","stats-prev")+btn("Mois actuel","stats-today")+btn("›","stats-next")+'</div></div><div class="ch-grid">'+stat("Événements du mois",occ.length)+stat("Temps planifié",hours(total))+stat("Tâches terminées (total)",db.tasks.filter(t=>t.completed).length)+stat("Objectifs atteints (total)",db.objectives.filter(o=>Number(o.progress)>=100).length)+'</div><section class="card"><h3>Répartition du temps par calendrier</h3>'+(total?groups.map(c=>{const ms=duration(occ.filter(e=>c.id==="__unknown"?!db.calendars.some(k=>k.id===e.calendarId):e.calendarId===c.id),a,b);return '<div class="ch-line">'+dot(c.id)+'<div class="ch-grow"><div class="ch-row ch-between"><strong>'+esc(c.name)+'</strong><span>'+esc(hours(ms))+'</span></div><div class="ch-bar" style="margin-top:6px"><span style="--event-color:'+safeColor(c.color)+';width:'+(ms/total*100)+'%"></span></div></div></div>';}).join(""):empty("Aucune durée planifiée pour ce mois."))+'</section><section class="card"><h3>Temps par jour</h3>'+listDays(a,b).map(d=>{const ms=duration(occ,d,addDays(d,1));return ms?'<div class="ch-line"><div style="width:100px">'+esc(fmt(d,{weekday:"short",day:"numeric",month:"short"}))+'</div><div class="ch-grow"><div class="ch-bar"><span style="width:'+Math.min(100,ms/28800000*100)+'%"></span></div></div><strong>'+esc(hours(ms))+'</strong></div>':"";}).join("")+(total?"":empty("Aucune donnée à afficher."))+'<p class="ch-muted">Les durées superposées sont additionnées. Les journées entières sont exclues.</p></section></div>';
}
function renderSettingsBase(){
    return '<div class="ch-stack ch-settings"><section class="card ch-stack"><h3>Préférences</h3><div class="ch-two"><label class="ch-field">Thème<select class="ch-select" id="ch-theme">'+opt("light","Clair",db.settings.theme)+opt("dark","Sombre",db.settings.theme)+'</select></label><label class="ch-field">Vue par défaut<select class="ch-select" id="ch-default-view">'+[["month","Mois"],["week","Semaine"],["day","Jour"],["year","Année"],["list","Liste"]].map(([v,l])=>opt(v,l,db.settings.defaultView)).join("")+'</select></label></div></section><section class="card"><div class="ch-row ch-between"><h3>Calendriers</h3>'+btn("+ Calendrier","new-calendar","","primary")+'</div>'+db.calendars.map(c=>'<div class="ch-line"><input class="ch-check" type="checkbox" aria-label="Afficher '+esc(c.name)+'" data-toggle-calendar="'+esc(c.id)+'" '+(c.visible!==false?"checked":"")+'>'+dot(c.id)+'<div class="ch-grow">'+esc(c.name)+'</div>'+btn("Modifier","edit-calendar",idAttr(c.id),"small")+'</div>').join("")+'</section><section class="card ch-stack"><h3>Données et sauvegardes</h3><p class="ch-muted">Les données restent dans ce navigateur. Exportez régulièrement une sauvegarde JSON. Aucun compte ou serveur requis.</p><div class="ch-row">'+btn("Exporter les données","export-json","","primary")+btn("Importer les données","import-json")+btn("Exporter l’agenda ICS","export-ics")+'</div><input hidden id="ch-import" type="file" accept=".json,application/json"></section><section class="card"><h3>À propos</h3><p>CHRONERY 1.0.0 — logiciel open source. Licence MIT.</p></section></div>';
}
const workStart=()=>db.settings.workStart||"09:00";
const workEnd=()=>db.settings.workEnd||"17:00";
const minute=s=>{const [h,m]=String(s).split(":").map(Number);return h*60+m;};
function workDate(d,s){const m=minute(s);return new Date(d.getFullYear(),d.getMonth(),d.getDate(),Math.floor(m/60),m%60);}
function suggestTaskSlot(task,reference=today()){
    const estimate=Math.max(15,Math.min(480,Number(task.estimateMinutes)||60));
    const a=day(reference),limit=task.dueDate&&task.dueDate>=dk(a)?Math.min(+addDays(a,31),+addDays(fromKey(task.dueDate),1)):+addDays(a,31);
    const all=occurrences(a,new Date(limit));
    for(const d of listDays(a,new Date(limit))){
        if(d.getDay()===0||d.getDay()===6)continue;
        if(db.settings.publicHolidays!==false&&holidays(d.getFullYear()).has(dk(d)))continue;
        const end=workDate(d,workEnd()),start=workDate(d,workStart());if(end<=start)continue;
        let cursor=new Date(Math.max(+start,Math.ceil(+reference/900000)*900000));
        for(const e of all.filter(e=>e.occStart<end&&e.occEnd>start).sort((a,b)=>a.occStart-b.occStart)){
            if(+cursor+estimate*60000<=+e.occStart&&+cursor+estimate*60000<=+end)break;
            if(e.occEnd>cursor)cursor=new Date(Math.ceil(+e.occEnd/900000)*900000);
        }
        if(+cursor+estimate*60000<=+end)return {start:dt(cursor),end:dt(new Date(+cursor+estimate*60000))};
    }
    return null;
}
function planTask(id){
    const t=db.tasks.find(x=>x.id===id);if(!t)return;
    const slot=suggestTaskSlot(t);
    if(!slot){notify("Aucun créneau libre trouvé sur les 30 prochains jours ou avant l’échéance.");return;}
    openEditor("events",null,{title:t.title,notes:t.notes,taskId:t.id,...slot});
}
function planningExtras(){
    const tasks=db.tasks.filter(t=>!t.completed),estimate=tasks.reduce((s,t)=>s+(Number(t.estimateMinutes)||60),0);
    const linked=new Set(db.events.filter(e=>e.taskId).map(e=>e.taskId));
    const a=weekStart(today()),b=addDays(a,7),occ=occurrences(a,b);
    const working=listDays(a,b).filter(d=>d.getDay()!==0&&d.getDay()!==6&&!(db.settings.publicHolidays!==false&&holidays(d.getFullYear()).has(dk(d))));
    const capacity=Math.max(0,minute(workEnd())-minute(workStart()))*60000*working.length;
    const busy=working.reduce((sum,d)=>sum+duration(occ,workDate(d,workStart()),workDate(d,workEnd())),0);
    return '<div class="ch-grid">'+stat("Durée estimée des tâches ouvertes",hours(estimate*60000))+stat("Tâches avec un créneau",tasks.filter(t=>linked.has(t.id)).length)+stat("Capacité de travail cette semaine",hours(capacity))+stat("Temps planifié dans les horaires",hours(busy))+'</div><p class="ch-muted">Créneaux proposés du lundi au vendredi dans vos horaires, hors jours fériés (si activés). Les durées superposées sont cumulées.</p>';
}
let reminderLog={};
try{reminderLog=JSON.parse(localStorage.getItem("chronery.reminders")||"{}")||{};if(typeof reminderLog!=="object")reminderLog={};}catch{}
async function reminderCheck(){
    try{
        db=loadDatabase();const now=today(),until=new Date(+now+86400000+60000);
        const hits=[];
        for(const e of occurrences(new Date(+now-60000),until)){
            const lead=Number(e.reminderMinutes??-1);if(lead<0||!Number.isFinite(lead))continue;
            const key=e.id+"|"+dt(e.occStart)+"|"+lead;
            if(+e.occStart-lead*60000<=+now&&+e.occStart>=+now-60000&&!reminderLog[key])hits.push({key,title:e.title,date:time(e.occStart)});
        }
        for(const t of db.tasks){if(t.completed||!t.dueDate||!t.reminder)continue;const due=date(t.dueDate+"T"+(t.reminderTime||"09:00"));const key="task|"+t.id+"|"+t.dueDate;if(+due<=+now&&dk(due)===dk(now)&&!reminderLog[key])hits.push({key,title:t.title,date:"Tâche à terminer"});}
        for(const hit of hits){
            reminderLog[hit.key]=Date.now();notify("Rappel : "+hit.title+" · "+hit.date);
            if(db.settings.systemNotifications&&typeof Notification!=="undefined"&&Notification.permission==="granted"){
                try{const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.showNotification("CHRONERY — Rappel",{body:hit.title+" · "+hit.date,tag:hit.key});else new Notification("CHRONERY — Rappel",{body:hit.title+" · "+hit.date,tag:hit.key});}catch{}
            }
        }
        if(hits.length){for(const k of Object.keys(reminderLog))if(Date.now()-reminderLog[k]>31*86400000)delete reminderLog[k];try{localStorage.setItem("chronery.reminders",JSON.stringify(reminderLog));}catch{}}
    }catch(error){console.warn("Rappels :",error.message);}
}
async function enableNotifications(){
    if(typeof Notification==="undefined"){notify("Notifications non disponibles dans ce navigateur.");return;}
    const permission=await Notification.requestPermission();
    updateDatabase(d=>{d.settings.systemNotifications=permission==="granted";});
    notify(permission==="granted"?"Notifications autorisées.":"Notifications système non autorisées.");
}

function settingsExtras(){
    return '<div class="ch-stack ch-settings"><section class="card ch-stack ch-data-info"><h3>Calendriers publics français</h3><div class="ch-extra-controls"><label><input type="checkbox" id="ch-holidays" '+(db.settings.publicHolidays!==false?"checked":"")+'> Jours fériés nationaux (métropole)</label><label>Vacances scolaires <select id="ch-school-zone" class="ch-select ch-filter">'+[["none","Masquées"],["A","Zone A"],["B","Zone B"],["C","Zone C"],["ABC","Zones A, B et C"]].map(([v,l])=>opt(v,l,schoolZone())).join("")+'</select></label>'+btn("Actualiser les dates","refresh-school")+'</div><p class="ch-muted">Vacances : le départ a lieu après la classe, la reprise le matin de la date de fin. Les périodes 2026–2028 dont les deux dates sont publiées sont incluses ; les autres dépendent de l’API officielle. Aucune fête locale supplémentaire.</p><p class="ch-muted">Sources : <a href="'+SCHOOL_INFO+'" target="_blank" rel="noopener">Service Public</a> · <a href="https://data.education.gouv.fr/explore/assets/fr-en-calendrier-scolaire/" target="_blank" rel="noopener">Éducation nationale, Licence Ouverte</a> · <a href="https://www.data.gouv.fr/dataservices/jours-feries" target="_blank" rel="noopener">Jours fériés, data.gouv.fr</a>.</p></section>'+
    '<section class="card ch-stack"><h3>Horaires et rappels</h3><div class="ch-two"><label class="ch-field">Début de journée de travail<input class="ch-input" type="time" id="ch-work-start" value="'+esc(workStart())+'"></label><label class="ch-field">Fin de journée de travail<input class="ch-input" type="time" id="ch-work-end" value="'+esc(workEnd())+'"></label></div><div class="ch-row">'+btn("Autoriser les notifications","enable-notifications","","primary")+(db.settings.systemNotifications?btn("Désactiver","disable-notifications"):"")+'</div><p class="ch-muted">Les rappels intégrés nécessitent une application ouverte. Les notifications du système nécessitent aussi l’autorisation du navigateur. Aucun rappel garanti lorsque CHRONERY est fermé.</p></section>'+
    '<section class="card ch-stack"><h3>Importer un calendrier externe</h3><p class="ch-muted">Depuis Google Agenda ou Outlook, exportez un fichier iCalendar (.ics), puis importez-le ci-dessous. Les doublons identifiés par UID et les règles complexes incompatibles sont ignorés.</p><label class="ch-field">Calendrier de destination<select class="ch-select" id="ch-ics-calendar">'+db.calendars.map(c=>opt(c.id,c.name,db.calendars[0]?.id)).join("")+'</select></label><div class="ch-row">'+btn("Importer un fichier ICS","import-ics","","primary")+'</div><input hidden id="ch-ics-file" type="file" accept=".ics,text/calendar"></section>'+
    '<section class="card ch-stack"><h3>Application et changement d’appareil</h3><p class="ch-muted">CHRONERY est autonome. Après une première visite en ligne et une mise en cache réussie, les fonctions personnelles sont disponibles hors connexion. Pour changer d’appareil, exportez la sauvegarde JSON puis importez-la sur l’autre appareil. Les données restent locales, sans compte.</p><div class="ch-row">'+btn("Installer CHRONERY","install-app")+'</div></section></div>';
}
let installPrompt=null;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;});
async function installApp(){
    if(installPrompt){await installPrompt.prompt();installPrompt=null;}
    else notify("Si votre navigateur le permet : menu du navigateur → Installer CHRONERY / Ajouter à l’écran d’accueil.");
}

function renderPlanning(){return '<div class="ch-stack">'+planningExtras()+renderPlanningBase()+'</div>';}
function statsExtras(){
    const a=monthStart(statsMonth),b=monthEnd(a),events=occurrences(a,b),tasks=db.tasks;
    const days=listDays(a,b).filter(d=>d.getDay()!==0&&d.getDay()!==6&&!(db.settings.publicHolidays!==false&&holidays(d.getFullYear()).has(dk(d))));
    const capacity=Math.max(0,minute(workEnd())-minute(workStart()))*60000*days.length;
    const planned=days.reduce((sum,d)=>sum+duration(events,workDate(d,workStart()),workDate(d,workEnd())),0);
    const weeks=[];for(let start=weekStart(a);start<b;start=addDays(start,7)){const x=new Date(Math.max(+a,+start)),y=new Date(Math.min(+b,+addDays(start,7)));weeks.push({n:isoWeek(start),ms:duration(events,x,y)});}
    const max=Math.max(1,...weeks.map(w=>w.ms)),total=tasks.length,done=tasks.filter(t=>t.completed).length;
    return '<div class="ch-grid">'+stat("Capacité de travail du mois",hours(capacity))+stat("Planifié dans les horaires",hours(planned))+stat("Taux de charge",capacity?Math.round(planned/capacity*100)+" %":"—")+stat("Taux de tâches terminées (total)",total?Math.round(done/total*100)+" %":"—")+'</div><div class="ch-two"><section class="card"><h3>Temps par semaine dans le mois</h3>'+weeks.map(w=>'<div class="ch-line"><span>Semaine '+w.n+'</span><div class="ch-grow"><div class="ch-bar"><span style="width:'+(w.ms/max*100)+'%"></span></div></div><strong>'+esc(hours(w.ms))+'</strong></div>').join("")+'</section><section class="card"><h3>Tâches ouvertes par priorité</h3>'+Object.entries(pri).map(([v,l])=>{const n=tasks.filter(t=>!t.completed&&(t.priority||"normal")===v).length;return '<div class="ch-line"><div class="ch-grow"><strong>'+esc(l)+'</strong></div><strong>'+n+'</strong></div>';}).join("")+'<p class="ch-muted">Situation actuelle, toutes dates confondues.</p></section></div>';
}
function renderStats(){return '<div class="ch-stack"><div class="ch-report">'+btn("Exporter le mois en CSV","export-report","","primary")+btn("Imprimer / PDF","print-report")+'</div>'+renderStatsBase()+statsExtras()+'</div>';}
function renderSettings(){return '<div class="ch-stack">'+renderSettingsBase()+settingsExtras()+'</div>';}
function render(){
    try{
        db=loadDatabase();
        document.body.classList.toggle("ch-dark",db.settings.theme==="dark");
        $("page-title").textContent=current==="accueil"?"Tableau de bord":pages[current];
        $("current-date").textContent=fmt(today(),{weekday:"long",day:"numeric",month:"long",year:"numeric"});$("current-date").dateTime=dk(today());
        document.title="CHRONERY – "+pages[current];
        $("navigation").querySelectorAll("[data-page]").forEach(a=>{const active=a.dataset.page===current;a.classList.toggle("active",active);if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
        const functions={accueil:renderHome,agenda:renderAgenda,taches:renderTasks,planification:renderPlanning,statistiques:renderStats,parametres:renderSettings};
        const focus=document.activeElement,wasSearch=focus?.id==="ch-search",cursor=wasSearch?focus.selectionStart:0,scroll=$("ch-time-scroll")?.scrollTop;
        $("page-content").innerHTML=functions[current]();
        if(current==="agenda")setTimeout(()=>refreshSchool(selected.getFullYear()),0);
        if(wasSearch){$("ch-search")?.focus();$("ch-search")?.setSelectionRange(cursor,cursor);}
        if($("ch-time-scroll"))$("ch-time-scroll").scrollTop=scroll??7*48;
    }catch(error){$("page-content").textContent="Erreur de lecture des données : "+error.message;console.error(error);}
}
function navigate(page){
    if(!Object.hasOwn(pages,page))page="accueil";
    if(location.hash==="#"+page){current=page;render();}else location.hash=page;
}
function route(){
    const page=location.hash.slice(1);
    current=Object.hasOwn(pages,page)?page:"accueil";query="";render();
}
function field(label,name,type,value="",extra="",full=false){
    return '<label class="ch-field '+(full?"full":"")+'">'+esc(label)+'<input class="ch-input" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
}
function selectField(label,name,options){
    return '<label class="ch-field">'+esc(label)+'<select class="ch-select" name="'+name+'">'+options+'</select></label>';
}
function notesField(value){return '<label class="ch-field full">Notes<textarea class="ch-textarea" name="notes" rows="3" maxlength="4000">'+esc(value)+'</textarea></label>';}
function openEditor(collection,id=null,defaults={}){
    const original=db[collection].find(i=>i.id===id),i={...(original||{}),...defaults};editing={collection,id};
    let fields="",title="";
    if(collection==="events"){
        let start=defaults.start||i.start||dk(selected)+"T09:00",end=defaults.end||i.end||dt(new Date(date(start).getTime()+3600000));
        title=id?"Modifier l’événement":"Nouvel événement";
        fields=field("Titre","title","text",i.title,"required maxlength=200",true)+selectField("Calendrier","calendarId",db.calendars.map(c=>opt(c.id,c.name,i.calendarId||db.calendars[0]?.id)).join(""))+selectField("Type","allDay",opt("no","Horaire",i.allDay?"yes":"no")+opt("yes","Journée entière",i.allDay?"yes":"no"))+field("Début","start","datetime-local",start,"required")+field("Fin (exclusive)","end","datetime-local",end,"required")+selectField("Répétition","repeat",[["none","Jamais"],["daily","Tous les jours"],["weekly","Chaque semaine"],["monthly","Chaque mois"],["yearly","Chaque année"]].map(([v,l])=>opt(v,l,i.repeat||"none")).join(""))+field("Intervalle (1 = chaque période)","repeatInterval","number",i.repeatInterval||1,"min=1 max=365")+field("Répéter jusqu’au (facultatif)","repeatUntil","date",i.repeatUntil||"")+field("Nombre d’occurrences (0 = illimité)","repeatCount","number",i.repeatCount||0,"min=0 max=10000")+'<div class="ch-week-days">'+[1,2,3,4,5,6,0].map((n,j)=>'<label><input type="checkbox" name="repeatDays" value="'+n+'" '+(Array.isArray(i.repeatDays)&&i.repeatDays.includes(n)?"checked":"")+'>'+weekdays[j]+'</label>').join("")+'<span class="ch-muted">Jours personnalisés pour répétition hebdomadaire (aucun = jour du début).</span></div>'+field("Dates exclues (AAAA-MM-JJ, virgules)","repeatExclusions","text",(i.repeatExclusions||[]).join(", "),"",true)+selectField("Rappel", "reminderMinutes", [[-1,"Aucun"],[0,"À l’heure"],[5,"5 minutes avant"],[15,"15 minutes avant"],[30,"30 minutes avant"],[60,"1 heure avant"],[1440,"1 jour avant"]].map(([v,l])=>opt(String(v),l,String(i.reminderMinutes??-1))).join(""))+field("Lieu","location","text",i.location||"","maxlength=200",true)+notesField(i.notes);
    }else if(collection==="tasks"){
        title=id?"Modifier la tâche":"Nouvelle tâche";
        fields=field("Titre","title","text",i.title,"required maxlength=200",true)+field("Échéance","dueDate","date",i.dueDate||"")+selectField("Priorité","priority",Object.entries(pri).map(([v,l])=>opt(v,l,i.priority||"normal")).join(""))+field("Durée estimée (minutes)","estimateMinutes","number",i.estimateMinutes||60,"min=15 max=480 step=15 required")+selectField("Rappel échéance","reminder",opt("no","Non",i.reminder?"yes":"no")+opt("yes","Oui",i.reminder?"yes":"no"))+field("Heure du rappel","reminderTime","time",i.reminderTime||"09:00")+notesField(i.notes);
    }else if(collection==="objectives"){
        title=id?"Modifier l’objectif":"Nouvel objectif";
        fields=field("Titre","title","text",i.title,"required maxlength=200",true)+field("Échéance","dueDate","date",i.dueDate||"")+field("Avancement (%)","progress","number",i.progress||0,"min=0 max=100 required")+notesField(i.notes);
    }else{
        title=id?"Modifier le calendrier":"Nouveau calendrier";
        fields=field("Nom","name","text",i.name,"required maxlength=80",true)+field("Couleur","color","color",safeColor(i.color));
    }
    $("modal-container").innerHTML='<dialog class="ch-modal" id="ch-dialog"><form id="ch-form"><h2>'+esc(title)+'</h2><div class="ch-form">'+fields+'</div><div id="ch-warning" class="ch-notice" role="status"></div><div class="ch-actions">'+(id?btn("Supprimer","delete-item","","danger"):"")+btn("Annuler","close-dialog")+'<button class="ch-btn primary" type="submit">Enregistrer</button></div></form></dialog>';
    const dialog=$("ch-dialog");dialog.addEventListener("close",()=>{editing=null;$("modal-container").replaceChildren();},{once:true});
    const form=$("ch-form");
    if(collection==="events"){
        function syncDay(){
            const all=form.elements.allDay.value==="yes";
            for(const name of ["start","end"]){const el=form.elements[name],v=el.value;el.type=all?"date":"datetime-local";el.value=all?v.slice(0,10):(v.length===10?v+(name==="start"?"T09:00":"T10:00"):v);}
            if(all&&form.elements.end.value<=form.elements.start.value)form.elements.end.value=dk(addDays(fromKey(form.elements.start.value),1));
        }
        form.elements.allDay.addEventListener("change",syncDay);syncDay();
        function syncRepeat(){const repeat=form.elements.repeat.value;for(const name of ["repeatInterval","repeatUntil","repeatCount","repeatExclusions"])form.elements[name].closest("label").classList.toggle("ch-hidden",repeat==="none");form.querySelector(".ch-week-days").classList.toggle("ch-hidden",repeat!=="weekly");}
        form.elements.repeat.addEventListener("change",syncRepeat);syncRepeat();
        form.addEventListener("input",()=>{
            const a=date(form.elements.start.value),b=date(form.elements.end.value);
            if(!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a){$("ch-warning").textContent="La fin doit être après le début.";return;}
            const conflict=occurrences(a,b).some(e=>e.id!==id&&!e.allDay&&form.elements.allDay.value==="no");
            $("ch-warning").textContent=conflict?"Attention : un événement chevauche ce créneau.":"";
        });
    }
    form.addEventListener("submit",e=>{
        e.preventDefault();const values=Object.fromEntries(new FormData(form));let data;
        try{
            if(collection==="events"){
                const allDay=values.allDay==="yes",start=values.start+(allDay?"T00:00":""),end=values.end+(allDay?"T00:00":"");
                if(!(date(end)>date(start)))throw Error("La fin doit être après le début.");
                if(!allDay&&occurrences(date(start),date(end)).some(e=>e.id!==id&&!e.allDay)&&!confirm("Un événement chevauche ce créneau. Enregistrer quand même ?"))return;
                if(values.repeat!=="none"&&values.repeatUntil&&values.repeatUntil<start.slice(0,10))throw Error("La récurrence ne peut pas se terminer avant le début.");
                if(values.repeat!=="none"&&values.repeatUntil&&Number(values.repeatCount)>0)throw Error("Choisissez une date de fin OU un nombre d’occurrences.");
                const exclusions=(values.repeatExclusions||"").split(",").map(x=>x.trim()).filter(Boolean);if(exclusions.some(x=>!/^\d{4}-\d{2}-\d{2}$/.test(x)||dk(fromKey(x))!==x))throw Error("Dates exclues : format AAAA-MM-JJ.");
                data={title:values.title.trim(),calendarId:values.calendarId,allDay,start,end,repeat:values.repeat,repeatUntil:values.repeat==="none"?"":values.repeatUntil,repeatInterval:Number(values.repeatInterval)||1,repeatCount:Number(values.repeatCount)||0,repeatDays:new FormData(form).getAll("repeatDays").map(Number),repeatExclusions:exclusions,reminderMinutes:Number(values.reminderMinutes),location:values.location,notes:values.notes};
                if(defaults.taskId)data.taskId=defaults.taskId;
            }else if(collection==="tasks")data={title:values.title.trim(),dueDate:values.dueDate,priority:values.priority,estimateMinutes:Number(values.estimateMinutes)||60,reminder:values.reminder==="yes",reminderTime:values.reminderTime||"09:00",notes:values.notes,completed:!!original?.completed};
            else if(collection==="objectives")data={title:values.title.trim(),dueDate:values.dueDate,progress:Number(values.progress),notes:values.notes};
            else data={name:values.name.trim(),color:safeColor(values.color),visible:original?.visible!==false};
            if(!(data.title||data.name))throw Error("Le nom est obligatoire.");
            if(id)updateItem(collection,id,data);else addItem(collection,data);
            dialog.close();notify("Enregistré.");
        }catch(error){$("ch-warning").textContent=error.message;}
    });
    dialog.showModal();
}
function download(filename,content,mime){
    const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement("a");
    a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
const icsEscape=s=>String(s||"").replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
function exportIcs(){
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CHRONERY//Agenda//FR","CALSCALE:GREGORIAN"];
    for(const e of db.events){
        const s=date(e.start),end=date(e.end);if(!Number.isFinite(+s)||!Number.isFinite(+end))continue;
        const dateFormat=d=>dk(d).replace(/-/g,""),timeFormat=d=>dt(d).replace(/[-:]/g,"")+"00";
        lines.push("BEGIN:VEVENT","UID:"+icsEscape(e.icsUid||e.id+"@chronery"),"DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z"),"SUMMARY:"+icsEscape(e.title),"DESCRIPTION:"+icsEscape(e.notes),"LOCATION:"+icsEscape(e.location));
        if(e.allDay)lines.push("DTSTART;VALUE=DATE:"+dateFormat(s),"DTEND;VALUE=DATE:"+dateFormat(end));else lines.push("DTSTART:"+timeFormat(s),"DTEND:"+timeFormat(end));
        if(["daily","weekly","monthly","yearly"].includes(e.repeat)){let r="RRULE:FREQ="+e.repeat.toUpperCase();if(Number(e.repeatInterval)>1)r+=";INTERVAL="+Number(e.repeatInterval);if(e.repeat==="weekly"&&e.repeatDays?.length)r+=";BYDAY="+e.repeatDays.map(v=>ICS_DAYS[v]).join(",");if(Number(e.repeatCount)>0)r+=";COUNT="+Number(e.repeatCount);else if(e.repeatUntil)r+=";UNTIL="+e.repeatUntil.replace(/-/g,"")+(e.allDay?"":"T235959");lines.push(r);if(e.repeatExclusions?.length)lines.push((e.allDay?"EXDATE;VALUE=DATE:":"EXDATE:")+e.repeatExclusions.map(x=>x.replace(/-/g,"")+(e.allDay?"":"T"+pad(s.getHours())+pad(s.getMinutes())+"00")).join(","));}
        lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");const folded=lines.map(line=>{let chunk="",bytes=0,result=[];for(const c of line){const n=new TextEncoder().encode(c).length;if(bytes+n>75){result.push(chunk);chunk=" ";bytes=1;}chunk+=c;bytes+=n;}result.push(chunk);return result.join("\r\n");});download("chronery.ics",folded.join("\r\n")+"\r\n","text/calendar;charset=utf-8");
}
/* Import iCalendar (Google Agenda, Outlook et autres exporteurs ICS). */
const ICS_DAYS=["SU","MO","TU","WE","TH","FR","SA"];
const TZ_MAP={"Romance Standard Time":"Europe/Paris","W. Europe Standard Time":"Europe/Berlin","GMT Standard Time":"Europe/London","Central Europe Standard Time":"Europe/Budapest","Eastern Standard Time":"America/New_York","Pacific Standard Time":"America/Los_Angeles"};
const icsUnescape=s=>String(s||"").replace(/\\([nN,;\\])/g,(_,v)=>v==="n"||v==="N"?"\n":v);
function icsProperty(line){
    const idx=line.indexOf(":");if(idx<0)return null;
    const [name,...params]=line.slice(0,idx).split(";");
    const p={};for(const item of params){const i=item.indexOf("=");if(i>0)p[item.slice(0,i).toUpperCase()]=item.slice(i+1).replace(/^"|"$/g,"");}
    return {name:name.toUpperCase(),params:p,value:line.slice(idx+1)};
}
function zonedDate(parts,tz){
    const [y,m,d,h,mi,se]=parts;
    let instant=Date.UTC(y,m-1,d,h,mi,se);
    const fmt=new Intl.DateTimeFormat("en-US",{timeZone:TZ_MAP[tz]||tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
    const target=instant;
    for(let i=0;i<4;i++){const o=Object.fromEntries(fmt.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));const got=Date.UTC(+o.year,+o.month-1,+o.day,+o.hour,+o.minute,+o.second);const delta=target-got;if(!delta)return new Date(instant);instant+=delta;}
    throw Error("Heure de fuseau ambiguë ou inexistante");
}
function icsDate(prop){
    if(!prop)throw Error("Date absente");
    const v=prop.value.trim(),m=v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/i);
    if(!m)throw Error("Date non compatible");
    const parts=[+m[1],+m[2],+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)];
    const check=new Date(Date.UTC(parts[0],parts[1]-1,parts[2],parts[3],parts[4],parts[5]));if(check.getUTCFullYear()!==parts[0]||check.getUTCMonth()+1!==parts[1]||check.getUTCDate()!==parts[2]||check.getUTCHours()!==parts[3]||check.getUTCMinutes()!==parts[4]||check.getUTCSeconds()!==parts[5])throw Error("Date invalide");
    const allDay=!m[4],tz=prop.params.TZID;
    let d;if(allDay)d=new Date(parts[0],parts[1]-1,parts[2]);else if(m[7])d=new Date(Date.UTC(parts[0],parts[1]-1,parts[2],parts[3],parts[4],parts[5]));else if(tz)d=zonedDate(parts,tz);else d=new Date(parts[0],parts[1]-1,parts[2],parts[3],parts[4],parts[5]);
    if(!Number.isFinite(+d))throw Error("Date invalide");return {d,allDay};
}
function parseIcs(raw,calendarId){
    const lines=raw.replace(/\r?\n[ \t]/g,"").split(/\r?\n/);const items=[],skipped=[],blockedUids=new Set();let event=null,nesting=0;
    for(const line of lines){
        if(line.trim()==="BEGIN:VEVENT"){event=[];nesting=0;continue;}
        if(!event)continue;
        if(line.startsWith("BEGIN:")){nesting++;continue;}
        if(line.trim()==="END:VEVENT"&&nesting===0){
            const get=name=>event.find(p=>p.name===name),title=icsUnescape(get("SUMMARY")?.value||"Sans titre");
            try{
                if(get("RECURRENCE-ID")&&get("UID")?.value)blockedUids.add(get("UID").value);
                if(get("RECURRENCE-ID")||get("RDATE")||get("EXRULE")||get("DURATION")||get("STATUS")?.value==="CANCELLED")throw Error("Exception ou format avancé non compatible");
                const a=icsDate(get("DTSTART")),b=get("DTEND")?icsDate(get("DTEND")):{d:a.allDay?addDays(a.d,1):null};
                if(!b.d||b.d<=a.d)throw Error("Fin absente ou invalide");
                let repeat="none",repeatInterval=1,repeatDays=[],repeatUntil="",repeatCount=0,repeatExclusions=[];
                const r=get("RRULE");if(r){
                    const sourceZone=get("DTSTART")?.params?.TZID;const browserZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
                    if(!a.allDay&&((sourceZone&&(TZ_MAP[sourceZone]||sourceZone)!==browserZone)||(get("DTSTART").value.endsWith("Z")&&browserZone!=="UTC")))throw Error("Série dans un autre fuseau : import non compatible");
                    const rules=Object.fromEntries(r.value.split(";").map(x=>x.split("=")));
                    const supported=["FREQ","INTERVAL","BYDAY","UNTIL","COUNT","WKST"];
                    if(Object.keys(rules).some(k=>!supported.includes(k))||!["DAILY","WEEKLY","MONTHLY","YEARLY"].includes(rules.FREQ)||rules.WKST&&rules.WKST!=="MO")throw Error("Récurrence avancée non compatible");
                    repeat=rules.FREQ.toLowerCase();repeatInterval=Number(rules.INTERVAL||1);
                    if(!Number.isInteger(repeatInterval)||repeatInterval<1||repeatInterval>365)throw Error("Intervalle non compatible");
                    if(rules.BYDAY){if(repeat!=="weekly"||rules.BYDAY.split(",").some(x=>!ICS_DAYS.includes(x)))throw Error("Règle BYDAY non compatible");repeatDays=rules.BYDAY.split(",").map(x=>ICS_DAYS.indexOf(x));}
                    if(rules.COUNT){repeatCount=Number(rules.COUNT);if(!Number.isInteger(repeatCount)||repeatCount<1||repeatCount>10000)throw Error("Nombre de répétitions non compatible");}
                    if(rules.UNTIL)repeatUntil=dk(icsDate({value:rules.UNTIL,params:{TZID:get("DTSTART")?.params?.TZID}}).d);
                    if(repeatCount&&repeatUntil)throw Error("Double limite de répétition");
                    for(const ex of event.filter(p=>p.name==="EXDATE"))for(const v of ex.value.split(","))repeatExclusions.push(dk(icsDate({...ex,value:v}).d));
                }
                items.push({title,calendarId,allDay:a.allDay,start:dt(a.d),end:dt(b.d),repeat,repeatInterval,repeatDays,repeatUntil,repeatCount,repeatExclusions,location:icsUnescape(get("LOCATION")?.value),notes:icsUnescape(get("DESCRIPTION")?.value),icsUid:get("UID")?.value||""});
            }catch(error){skipped.push({title,reason:error.message});}
            event=null;continue;
        }
        if(line.startsWith("END:")){nesting=Math.max(0,nesting-1);continue;}
        if(!nesting){const p=icsProperty(line);if(p)event.push(p);}
    }
    const accepted=items.filter(e=>{if(e.icsUid&&blockedUids.has(e.icsUid)){skipped.push({title:e.title,reason:"Série avec occurrences modifiées : import non compatible"});return false;}return true;});
    return {items:accepted,skipped};
}
async function importIcsFile(file){
    if(file.size>15*1024*1024)throw Error("Fichier ICS trop volumineux (15 Mo maximum).");
    const calendarId=$("ch-ics-calendar")?.value||db.calendars[0]?.id;
    const {items,skipped}=parseIcs(await file.text(),calendarId);
    const known=new Set(loadDatabase().events.map(e=>e.icsUid||e.id+"@chronery"));
    let duplicates=0;const additions=[];
    for(const i of items){if(i.icsUid&&known.has(i.icsUid)){duplicates++;continue;}if(i.icsUid)known.add(i.icsUid);additions.push(i);}
    if(!additions.length){notify("Aucun événement ajouté : "+duplicates+" doublon(s), "+skipped.length+" incompatible(s).");return;}
    if(!confirm("Importer "+additions.length+" événement(s) ? "+duplicates+" doublon(s) et "+skipped.length+" incompatible(s) seront ignorés."))return;
    updateDatabase(d=>{for(const i of additions)d.events.push({...i,id:crypto.randomUUID(),createdAt:new Date().toISOString()});});
    if(skipped.length)download("chronery-import-ignores.txt",skipped.map(x=>x.title+" : "+x.reason).join("\n"),"text/plain;charset=utf-8");
    notify(additions.length+" événement(s) importé(s).");
}
function validateBackup(raw){
    const d=JSON.parse(raw);
    if(!d||d.version!==1||!d.settings||typeof d.settings!=="object")throw Error("Sauvegarde incompatible.");
    for(const c of ["events","tasks","objectives","calendars"]){
        if(!Array.isArray(d[c]))throw Error("Collection manquante : "+c);
        if(new Set(d[c].map(i=>i?.id)).size!==d[c].length||d[c].some(i=>!i||typeof i.id!=="string"||!i.id))throw Error("Identifiants invalides : "+c);
    }
    const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&dk(fromKey(s))===s;
    if(!d.calendars.length||d.calendars.some(c=>typeof c.name!=="string"||!/^#[0-9a-f]{6}$/i.test(c.color||"")))throw Error("Calendriers invalides.");
    if(d.events.some(e=>typeof e.title!=="string"||!Number.isFinite(+date(e.start))||!(date(e.end)>date(e.start))||typeof e.allDay!=="boolean"||!["none","daily","weekly","monthly","yearly",undefined].includes(e.repeat)))throw Error("Événements invalides.");
    if(d.tasks.some(t=>typeof t.title!=="string"||(t.dueDate&&!validDate(t.dueDate))))throw Error("Tâches invalides.");
    if(d.objectives.some(o=>typeof o.title!=="string"||(o.dueDate&&!validDate(o.dueDate))))throw Error("Objectifs invalides.");
    return d;
}
function csvCell(value){
    const s=String(value??"");return '"'+(/^[=+\-@\t\r]/.test(s)?"'":"")+s.replace(/"/g,'""')+'"';
}
function exportReport(){
    const a=monthStart(statsMonth),b=monthEnd(a),occ=occurrences(a,b);
    const rows=[["Date de début","Date de fin","Titre","Calendrier","Durée dans le mois (h)","Journée entière"]];
    for(const e of occ)rows.push([dt(e.occStart),dt(e.occEnd),e.title,cal(e.calendarId).name,e.allDay?"":(duration([e],a,b)/3600000).toFixed(2).replace(".",","),e.allDay?"Oui":"Non"]);
    download("chronery-rapport-"+dk(a).slice(0,7)+".csv","\uFEFF"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n"),"text/csv;charset=utf-8");
}

const actions={
    "refresh-school":()=>{schoolAttempt.clear();return refreshSchool(selected.getFullYear(),true).then(()=>notify("Actualisation terminée ; les données en cache sont conservées si la source est indisponible."));},
    "enable-notifications":enableNotifications,
    "disable-notifications":()=>updateDatabase(d=>{d.settings.systemNotifications=false;}),
    "import-ics":()=>$("ch-ics-file")?.click(),
    "export-report":exportReport,
    "print-report":()=>window.print(),
    "install-app":installApp,
    "open-week":el=>{selected=fromKey(el.dataset.date);view="week";render();},
    "open-month":el=>{selected=fromKey(el.dataset.date);view="month";render();},
    "home-week-prev":()=>{dashboardWeekOffset--;render();},
    "home-week-next":()=>{dashboardWeekOffset++;render();},
    "home-week-today":()=>{dashboardWeekOffset=0;render();},
    "home-open-day":el=>{selected=fromKey(el.dataset.date);view="day";navigate("agenda");},
    "goto":el=>navigate(el.dataset.page),
    "new-event":()=>openEditor("events",null,{start:dk(current==="agenda"?selected:today())+"T09:00"}),
    "new-event-day":el=>openEditor("events",null,{start:el.dataset.date+"T09:00"}),
    "edit-event":el=>openEditor("events",el.dataset.id),
    "open-day":el=>{selected=fromKey(el.dataset.date);view="day";render();},
    "view":el=>{view=el.dataset.view;render();},
    "today":()=>{selected=day(today());render();},
    "previous":()=>move(-1),"next":()=>move(1),
    "new-task":()=>openEditor("tasks"),"edit-task":el=>openEditor("tasks",el.dataset.id),
    "task-filter":el=>{taskFilter=el.dataset.filter;render();},
    "plan-task":el=>planTask(el.dataset.id),
    "new-objective":()=>openEditor("objectives"),"edit-objective":el=>openEditor("objectives",el.dataset.id),
    "new-calendar":()=>openEditor("calendars"),"edit-calendar":el=>openEditor("calendars",el.dataset.id),
    "stats-prev":()=>{statsMonth=new Date(statsMonth.getFullYear(),statsMonth.getMonth()-1,1);render();},
    "stats-next":()=>{statsMonth=new Date(statsMonth.getFullYear(),statsMonth.getMonth()+1,1);render();},
    "stats-today":()=>{statsMonth=monthStart(today());render();},
    "close-dialog":()=>$("ch-dialog")?.close(),
    "delete-item":()=>{
        if(!editing?.id)return;const {collection,id}=editing;
        if(collection==="calendars"&&db.calendars.length<=1){notify("Conservez au moins un calendrier.");return;}
        if(!confirm(collection==="events"?"Supprimer cet événement et ses répétitions éventuelles ?":"Supprimer cet élément ?"))return;
        if(collection==="calendars"){
            const fallback=db.calendars.find(c=>c.id!==id).id;
            updateDatabase(d=>{d.calendars=d.calendars.filter(c=>c.id!==id);d.events.forEach(e=>{if(e.calendarId===id)e.calendarId=fallback;});});
            if(calendarFilter===id)calendarFilter="";
        }else deleteItem(collection,id);
        $("ch-dialog")?.close();render();notify("Supprimé.");
    },
    "export-json":()=>download("chronery-"+dk(today())+".json",exportDatabase(),"application/json"),
    "import-json":()=>$("ch-import")?.click(),
    "export-ics":exportIcs
};
function move(n){
    if(view==="year")selected=new Date(selected.getFullYear()+n,0,1);
    else if(view==="month")selected=new Date(selected.getFullYear(),selected.getMonth()+n,1);
    else selected=addDays(selected,n*(view==="week"?7:view==="list"?30:1));
    render();
}
document.addEventListener("click",e=>{
    const action=e.target.closest("[data-action]");
    if(action){try{Promise.resolve(actions[action.dataset.action]?.(action)).catch(error=>notify(error.message));}catch(error){notify(error.message);}return;}
    const lane=e.target.closest("[data-timeline]");
    if(lane){const y=e.clientY-lane.getBoundingClientRect().top,m=Math.max(0,Math.min(1380,Math.floor(y/.8/15)*15));openEditor("events",null,{start:lane.dataset.timeline+"T"+pad(Math.floor(m/60))+":"+pad(m%60)});}
});
document.addEventListener("input",e=>{if(e.target.id==="ch-search"){query=e.target.value.toLowerCase();render();}});
document.addEventListener("change",async e=>{
    const el=e.target;
    try{
        if(el.dataset.toggleTask){updateItem("tasks",el.dataset.toggleTask,{completed:el.checked});}
        else if(el.dataset.toggleCalendar){updateItem("calendars",el.dataset.toggleCalendar,{visible:el.checked});}
        else if(el.id==="ch-holidays"){updateDatabase(d=>{d.settings.publicHolidays=el.checked;});}
        else if(el.id==="ch-school-zone"){updateDatabase(d=>{d.settings.schoolZone=el.value;});}
        else if(el.id==="ch-work-start"||el.id==="ch-work-end"){const start=el.id==="ch-work-start"?el.value:workStart(),end=el.id==="ch-work-end"?el.value:workEnd();if(!start||!end||minute(end)<=minute(start)){render();throw Error("La fin des horaires doit suivre le début.");}updateDatabase(d=>{d.settings.workStart=start;d.settings.workEnd=end;});}
        else if(el.id==="ch-ics-file"&&el.files[0]){const file=el.files[0];el.value="";await importIcsFile(file);}
        else if(el.id==="ch-goto-date"&&el.value){selected=fromKey(el.value);render();}
        else if(el.id==="ch-calendar-filter"){calendarFilter=el.value;render();}
        else if(el.id==="ch-theme"){updateDatabase(d=>{d.settings.theme=el.value;});}
        else if(el.id==="ch-default-view"){view=el.value;updateDatabase(d=>{d.settings.defaultView=el.value;});}
        else if(el.id==="ch-import"&&el.files[0]){
            const file=el.files[0];el.value="";
            const raw=await file.text();
            const restored=validateBackup(raw);
            if(confirm("Restaurer "+restored.events.length+" événement(s), "+restored.tasks.length+" tâche(s) et "+restored.objectives.length+" objectif(s) ? Toutes les données locales actuelles seront remplacées.")){importDatabase(raw);view=["day","week","month","year","list"].includes(restored.settings.defaultView)?restored.settings.defaultView:"month";render();notify("Sauvegarde restaurée.");}
        }
    }catch(error){notify("Erreur : "+error.message);}
});
let dragId=null,dragTarget=null,dragOffset=0;
function moveEventTo(id,targetDate,minutes=null){
    const e=loadDatabase().events.find(x=>x.id===id);
    if(!e||!canDrag(e))return false;
    const a=date(e.start),b=date(e.end),d=fromKey(targetDate);
    if(!Number.isFinite(+d)||!Number.isFinite(+a)||!Number.isFinite(+b)||b<=a)return false;
    let start,end;
    if(minutes===null||e.allDay){
        const delta=dayNumber(d)-dayNumber(a);
        start=addDays(a,delta);end=addDays(b,delta);
    }else{
        const m=Math.max(0,Math.min(1425,minutes));
        start=new Date(d.getFullYear(),d.getMonth(),d.getDate(),Math.floor(m/60),m%60);
        end=new Date(+start+(b-a));
    }
    if(+a===+start&&+b===+end)return false;
    if(!e.allDay&&occurrences(start,end).some(o=>o.id!==id&&!o.allDay)&&!confirm("Ce créneau chevauche un autre événement. Déplacer quand même ?"))return false;
    updateItem("events",id,{start:dt(start),end:dt(end)});
    return true;
}
function clearDrag(){
    dragTarget?.classList.remove("ch-drop-active");dragTarget=null;dragId=null;dragOffset=0;
}
document.addEventListener("dragstart",e=>{
    const chip=e.target.closest("[data-drag-event]");
    if(!chip)return;
    dragId=chip.dataset.dragEvent;
    dragOffset=chip.classList.contains("ch-block")?Math.max(0,e.clientY-chip.getBoundingClientRect().top):0;
    e.dataTransfer.effectAllowed="move";
    e.dataTransfer.setData("text/plain",dragId);
});
document.addEventListener("dragover",e=>{
    if(!dragId)return;
    const target=e.target.closest("[data-drop-date],[data-timeline]");
    if(!target)return;
    e.preventDefault();e.dataTransfer.dropEffect="move";
    if(dragTarget!==target){dragTarget?.classList.remove("ch-drop-active");dragTarget=target;target.classList.add("ch-drop-active");}
});
document.addEventListener("dragleave",e=>{
    if(dragTarget&&!dragTarget.contains(e.relatedTarget)){dragTarget.classList.remove("ch-drop-active");dragTarget=null;}
});
document.addEventListener("drop",e=>{
    const target=e.target.closest("[data-drop-date],[data-timeline]");
    if(!dragId||!target)return;
    e.preventDefault();
    let minutes=null;
    if(target.dataset.timeline)minutes=Math.round((e.clientY-target.getBoundingClientRect().top-dragOffset)/.8/15)*15;
    try{if(moveEventTo(dragId,target.dataset.dropDate||target.dataset.timeline,minutes))notify("Événement déplacé.");}catch(error){notify(error.message);}
    clearDrag();
});
document.addEventListener("dragend",clearDrag);

window.addEventListener("hashchange",route);
window.addEventListener("chronery:data-changed",render);
try{const initial=loadDatabase();if(["day","week","month","year","list"].includes(initial.settings.defaultView))view=initial.settings.defaultView;}catch(error){console.error(error);}
route();
setInterval(()=>{if(!$("ch-dialog")&&!dragId)render();},60000);

/* Installation hors-ligne : les fichiers complémentaires sont à la racine du dépôt. */
if(typeof navigator!=="undefined"&&"serviceWorker" in navigator&&location.protocol==="https:"){
    const base=new URL("../",import.meta.url);
    const manifest=document.createElement("link");manifest.rel="manifest";manifest.href=new URL("manifest.webmanifest",base).href;document.head.append(manifest);
    navigator.serviceWorker.register(new URL("sw.js",base)).catch(error=>console.warn("Mode hors ligne :",error));
}
if(typeof navigator!=="undefined"){reminderCheck();setInterval(reminderCheck,30000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)reminderCheck();});}
