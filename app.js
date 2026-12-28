const CATEGORIES = {
  expense:[["Продукты","🛒"],["Кафе","☕"],["Транспорт","🚗"],["Жильё","⌂"],["Покупки","◈"],["Здоровье","✚"],["Подписки","↻"],["Развлечения","✦"],["Другое","＋"]],
  income:[["Зарплата","▣"],["Подработка","↗"],["Подарок","✧"],["Другое","＋"]]
};
const $ = id => document.getElementById(id);
let kind = "expense";
let currency = localStorage.getItem("zm_currency") || "BYN";
let items = JSON.parse(localStorage.getItem("zm_transactions") || "[]");
const today = new Date();
$("date").value = today.toISOString().slice(0,10);
$("monthLabel").textContent = new Intl.DateTimeFormat("ru-RU",{month:"long",year:"numeric"}).format(today);
function fmt(n){return new Intl.NumberFormat("ru-RU",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)+" "+currency}
function save(){localStorage.setItem("zm_transactions",JSON.stringify(items))}
function monthItems(){return items.filter(x=>{const d=new Date(x.date+"T12:00:00");return d.getMonth()===today.getMonth()&&d.getFullYear()===today.getFullYear()})}
function totals(){const m=monthItems();const income=m.filter(x=>x.kind==="income").reduce((s,x)=>s+x.amount,0);const expenses=m.filter(x=>x.kind==="expense").reduce((s,x)=>s+x.amount,0);return {income,expenses,balance:income-expenses,count:m.length}}
function render(){
 const t=totals();$("balance").innerHTML=`${fmt(t.balance).replace(" "+currency,` <small>${currency}</small>`)}`;
 $("income").textContent=fmt(t.income);$("expenses").textContent=fmt(t.expenses);$("count").textContent=t.count;
 const expenseItems=monthItems().filter(x=>x.kind==="expense");$("average").textContent=fmt(expenseItems.length?t.expenses/expenseItems.length:0);
 const recent=[...items].sort((a,b)=>b.created-a.created).slice(0,5);
 $("recent").innerHTML=recent.length?recent.map(rowHTML).join(""):`<div class="empty">Здесь появятся твои операции.<br>Нажми «＋», чтобы добавить первую.</div>`;
 const sums={};expenseItems.forEach(x=>sums[x.category]=(sums[x.category]||0)+x.amount);
 const cats=Object.entries(sums).sort((a,b)=>b[1]-a[1]);const max=cats[0]?.[1]||1;
 $("categoryPanel").innerHTML=cats.length?cats.map(([name,value])=>`<div class="category-row"><div class="cat-icon">${iconFor(name)}</div><div class="tx-main"><div class="tx-title">${esc(name)}</div><div class="bar"><span style="width:${value/max*100}%"></span></div></div><div class="cat-value">${fmt(value)}</div></div>`).join(""):`<div class="empty">Пока нет расходов за этот месяц.</div>`;
}
function rowHTML(x){return `<div class="transaction"><div class="cat-icon">${iconFor(x.category)}</div><div class="tx-main"><div class="tx-title">${esc(x.note||x.category)}</div><div class="tx-sub">${esc(x.category)} · ${new Date(x.date+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}</div></div><div class="tx-amount ${x.kind}">${x.kind==="income"?"+":"−"}${fmt(x.amount)}</div></div>`}
function iconFor(name){for(const group of Object.values(CATEGORIES)){const found=group.find(x=>x[0]===name);if(found)return found[1]}return "•"}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function fillCategories(){const list=CATEGORIES[kind];$("category").innerHTML=list.map(x=>`<option value="${x[0]}">${x[1]} ${x[0]}</option>`).join("");}
function openModal(){ $("modal").hidden=false; $("amount").value="";$("note").value="";$("date").value=new Date().toISOString().slice(0,10);fillCategories();setTimeout(()=>$("amount").focus(),100)}
function closeModal(){ $("modal").hidden=true }
$("quickAdd").onclick=openModal;$("closeModal").onclick=closeModal;
$("modal").addEventListener("click",e=>{if(e.target===$("modal"))closeModal()});
document.querySelectorAll("[data-kind]").forEach(b=>b.onclick=()=>{kind=b.dataset.kind;document.querySelectorAll("[data-kind]").forEach(x=>x.classList.toggle("selected",x===b));fillCategories()});
$("transactionForm").onsubmit=e=>{e.preventDefault();const amount=Number($("amount").value.replace(",", "."));if(!Number.isFinite(amount)||amount<=0){toast("Введи корректную сумму");return}
items.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),amount,kind,category:$("category").value,note:$("note").value.trim(),date:$("date").value,created:Date.now()});save();render();closeModal();toast("Операция сохранена")};
$("showAll").onclick=()=>{document.querySelector('[data-tab="history"]').click()};
document.querySelectorAll(".nav-item").forEach(b=>b.onclick=()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x===b));const tab=b.dataset.tab;if(tab==="history"){const list=[...items].sort((a,b)=>b.created-a.created);$("recent").innerHTML=list.length?list.map(rowHTML).join(""):`<div class="empty">История пока пуста.</div>`;document.querySelector(".section-head h2").textContent="Все операции";document.querySelector(".section-kicker").textContent="ИСТОРИЯ"}else if(tab==="home"){document.querySelector(".section-head h2").textContent="Последние операции";document.querySelector(".section-kicker").textContent="АКТИВНОСТЬ";render()}else if(tab==="stats"){document.querySelector(".section-head h2").textContent="Расходы по категориям";document.querySelector(".section-kicker").textContent="АНАЛИТИКА";$("recent").innerHTML=$("categoryPanel").innerHTML}else if(tab==="settings"){const current=currency;$("recent").innerHTML=`<div class="transaction"><div class="tx-main"><div class="tx-title">Валюта отображения</div><div class="tx-sub">Изменение не конвертирует уже внесённые суммы</div></div><select id="currencySelect" style="width:100px"><option>BYN</option><option>EUR</option><option>USD</option><option>RUB</option></select></div><div class="transaction"><div class="tx-main"><div class="tx-title">Хранение данных</div><div class="tx-sub">Локально в браузере этого устройства</div></div></div><button class="text-btn" id="exportData">Экспортировать резервную копию JSON</button>`;$("currencySelect").value=current;$("currencySelect").onchange=e=>{currency=e.target.value;localStorage.setItem("zm_currency",currency);render();toast("Валюта отображения изменена")};$("exportData").onclick=()=>{const blob=new Blob([JSON.stringify(items,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="zarplata-minus-backup.json";a.click();URL.revokeObjectURL(a.href)}}});
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
render();
