"use strict";
// Historical, illustrative exchange rates only. Keep each stored amount in its original currency.
const rates = {USD:1, EUR:0.85, GBP:0.73};
const $ = id => document.getElementById(id);
const validCurrency = currency => Object.hasOwn(rates,currency);
let selectedCurrency = 'USD', transactions = [], writable = true;
const message = document.createElement('p');
message.setAttribute('role','status');
$('transaction-list').before(message);
try {
    const savedCurrency = localStorage.getItem('currency');
    if (validCurrency(savedCurrency)) selectedCurrency = savedCurrency;
    const stored = JSON.parse(localStorage.getItem('transactions') || '[]');
    if (!Array.isArray(stored) || stored.some(t => !t || !Number.isFinite(t.amount) || typeof t.description !== 'string' || !['income','expense'].includes(t.type))) throw Error('Invalid transactions');
    transactions = stored.map(t=>({...t,currency:validCurrency(t.currency)?t.currency:selectedCurrency}));
} catch {
    writable=false;
    message.textContent='Saved transactions could not be read. Original storage has been preserved; editing is disabled.';
}
const convert = (amount, from, to=selectedCurrency) => amount * rates[to]/rates[from];
const amountFor = t => convert(t.amount,t.currency);
const money = amount => selectedCurrency+' '+amount.toFixed(2);
const localDate = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dateKey = raw => {
    if(typeof raw!=='string')return '';
    if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;
    const d=new Date(raw); return Number.isFinite(d.getTime())?localDate(d):'';
};
const monthKey = () => localDate(new Date()).slice(0,7);
const monthly = () => transactions.filter(t=>dateKey(t.date).slice(0,7)===monthKey());
const calculateStats = (items=transactions) => items.reduce((acc,t)=>{
    acc[t.type==='income'?'income':'expenses']+=amountFor(t);return acc;
},{income:0,expenses:0});
function persist(next) {
    if(!writable)return false;
    try {localStorage.setItem('transactions',JSON.stringify(next));transactions=next;message.textContent='';return true;}
    catch {message.textContent='Could not save transactions. Existing entries are unchanged.';return false;}
}
function budgetAmount() {
    const raw=Number(localStorage.getItem('monthlyBudget'));
    const currency=localStorage.getItem('monthlyBudgetCurrency');
    return Number.isFinite(raw)&&raw>0?convert(raw,validCurrency(currency)?currency:selectedCurrency):0;
}
function updateCurrency(currency) {
    if(!validCurrency(currency))return;
    // Record a legacy budget's currency before switching the display.
    if(localStorage.getItem('monthlyBudget')&&!validCurrency(localStorage.getItem('monthlyBudgetCurrency')))localStorage.setItem('monthlyBudgetCurrency',selectedCurrency);
    selectedCurrency=currency;localStorage.setItem('currency',currency);
    $('monthly-budget').value=budgetAmount() ? budgetAmount().toFixed(2):'';
    updateUI();
}
function updateBudgetProgress() {
    const target=budgetAmount(), spent=calculateStats(monthly()).expenses;
    const percent=target>0?Math.max(0,Math.min(100,spent/target*100)):0;
    $('budget-progress').style.width=percent+'%';
    $('budget-progress').textContent=target>0?Math.round(spent/target*100)+'% of monthly budget':'';
}
function displayTransactions() {
    const query=$('transaction-search').value.toLowerCase().trim(),start=$('start-date').value,end=$('end-date').value;
    const list=$('transaction-list');list.replaceChildren();
    for(const transaction of transactions.slice().reverse()){
        const date=dateKey(transaction.date);
        if(query&&!([transaction.description,transaction.category||''].join(' ').toLowerCase().includes(query)))continue;
        if(start&&(!date||date<start)||end&&(!date||date>end))continue;
        const li=document.createElement('li');li.className='transaction-item '+transaction.type+'-item';
        const details=document.createElement('div'),description=document.createElement('strong'),day=document.createElement('small');
        description.textContent=transaction.description;day.textContent=transaction.date;details.append(description,day);
        const actions=document.createElement('div'),amount=document.createElement('span'),remove=document.createElement('button');
        amount.textContent=money(amountFor(transaction));remove.textContent='×';remove.setAttribute('aria-label','Delete transaction');remove.disabled=!writable;
        remove.addEventListener('click',()=>{if(persist(transactions.filter(t=>t!==transaction)))updateUI();});
        actions.append(amount,remove);li.append(details,actions);list.append(li);
    }
}
function drawChart(id,type) {
    const canvas=$(id), ctx=canvas.getContext('2d');
    if(!ctx)return;
    canvas.width=400;canvas.height=200;
    ctx.fillStyle=getComputedStyle(document.body).color;
    ctx.font='14px sans-serif';ctx.fillText(type==='expense'?'Expenses by category':'Income by category',10,18);
    const categories=new Map();
    for(const t of transactions.filter(t=>t.type===type))categories.set(t.category||'Other',(categories.get(t.category||'Other')||0)+amountFor(t));
    const top=[...categories].sort((a,b)=>b[1]-a[1]).slice(0,6),max=Math.max(1,...top.map(x=>x[1]));
    if(!top.length){ctx.fillText('No transactions',10,45);return;}
    top.forEach(([label,value],i)=>{
        const y=30+i*27;
        ctx.fillStyle=getComputedStyle(document.body).color;ctx.fillText(String(label).slice(0,14),10,y+12);
        ctx.fillStyle=type==='expense'?'#d97706':'#16a34a';ctx.fillRect(125,y,Math.max(0,value/max)*140,14);
        ctx.fillStyle=getComputedStyle(document.body).color;ctx.fillText(money(value),270,y+12);
    });
}
function updateUI() {
    const {income,expenses}=calculateStats();
    $('balance').textContent=money(income-expenses);$('total-income').textContent=money(income);$('total-expenses').textContent=money(expenses);
    displayTransactions();updateBudgetProgress();drawChart('expense-chart','expense');drawChart('income-chart','income');
}
function addTransaction(){
    const description=$('description').value.trim(),amount=Number($('amount').value),type=$('type').value,category=$('category').value;
    if(!description||!Number.isFinite(amount)||amount<=0||!['income','expense'].includes(type)){message.textContent='Enter a description and a positive amount.';return;}
    const transaction={id:crypto.randomUUID(),description,amount,type,category,currency:selectedCurrency,date:localDate(new Date())};
    if(persist([...transactions,transaction])){$('description').value='';$('amount').value='';updateUI();}
}
function addIncome(){$('type').value='income';$('description').focus();}
function addExpense(){$('type').value='expense';$('description').focus();}
function filterByDate(){if($('start-date').value&&$('end-date').value&&$('start-date').value>$('end-date').value){message.textContent='The start date must be before the end date.';return;}message.textContent='';displayTransactions();}
function generateReport(){const s=calculateStats(monthly());message.textContent=monthKey()+' — income '+money(s.income)+', expenses '+money(s.expenses)+', balance '+money(s.income-s.expenses);}
function exportToPDF(){window.print();}
function csvCell(value){
    let s=String(value??'');
    if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
}
function exportToCSV(){
    if(!writable)return;
    const rows=[['Date','Description','Amount','Currency','Type','Category'],...transactions.map(t=>[t.date,t.description,t.amount,t.currency,t.type,t.category])];
    const blob=new Blob([rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='transactions.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function calculateAndDisplaySavings(){
    const target=Number($('target-amount').value),days=Number($('duration-days').value);
    if(!Number.isFinite(target)||target<=0||!Number.isSafeInteger(days)||days<=0){message.textContent='Enter a positive target and a whole number of days.';return;}
    message.textContent='';
    for(const [id,label,multiplier] of [['daily-savings','Daily Savings',1],['weekly-savings','Weekly Savings',7],['monthly-savings','Monthly Savings (30 days)',30]]){
        const heading=document.createElement('h3'),value=document.createElement('p');heading.textContent=label;value.textContent=money(target/days*multiplier);$(id).replaceChildren(heading,value);
    }
}
function setupRecurring(){
    if(!writable)return;
    const description=$('description').value.trim(),amount=Number($('amount').value);
    if(!description||!Number.isFinite(amount)||amount<=0){message.textContent='Enter a description and amount in the transaction form first.';return;}
    try {
        const templates=JSON.parse(localStorage.getItem('recurringTransactions')||'[]');
        if(!Array.isArray(templates))throw Error('Invalid templates');
        templates.push({description,amount,currency:selectedCurrency,type:$('type').value,category:$('category').value,frequency:'monthly'});
        localStorage.setItem('recurringTransactions',JSON.stringify(templates));renderTemplates();message.textContent='Monthly template saved. Apply it manually when the payment occurs.';
    }catch{message.textContent='Could not save template. Existing data preserved.';}
}
function renderTemplates(){
    const list=$('recurring-list');list.replaceChildren();
    let templates;try{templates=JSON.parse(localStorage.getItem('recurringTransactions')||'[]');if(!Array.isArray(templates))return;}catch{return;}
    templates.forEach((t,i)=>{
        if(!t||typeof t.description!=='string'||!Number.isFinite(t.amount))return;
        const item=document.createElement('li'),label=document.createElement('span'),apply=document.createElement('button'),remove=document.createElement('button');
        label.textContent=t.description+' — '+money(convert(t.amount,validCurrency(t.currency)?t.currency:selectedCurrency))+' (monthly template) ';
        apply.textContent='Use template';apply.addEventListener('click',()=>{$('description').value=t.description;$('amount').value=convert(t.amount,validCurrency(t.currency)?t.currency:selectedCurrency).toFixed(2);$('type').value=t.type;$('category').value=t.category;$('description').focus();});
        remove.textContent='Remove';remove.addEventListener('click',()=>{try{localStorage.setItem('recurringTransactions',JSON.stringify(templates.filter((_,index)=>index!==i)));renderTemplates();}catch{message.textContent='Could not remove template.';}});
        item.append(label,apply,remove);list.append(item);
    });
}
// Small arithmetic parser: decimal numbers, unary signs and + - * / only.
function evaluateExpression(input){
    if(input.length>160)throw Error('Too long');
    const tokens=input.match(/(?:\d+(?:\.\d*)?|\.\d+)|[+\-*/]/g)||[];
    if(tokens.join('')!==input.replace(/\s/g,'')||!tokens.length)throw Error('Invalid expression');
    let i=0;
    function number(){let sign=1;if(tokens[i]==='+'||tokens[i]==='-')sign=tokens[i++]==='-'?-1:1;const token=tokens[i++];if(!token||!/^\d|^\.\d/.test(token))throw Error('Expected number');return sign*Number(token);}
    function term(){let v=number();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++],n=number();v=op==='*'?v*n:v/n;}return v;}
    let v=term();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],n=term();v=op==='+'?v+n:v-n;}
    if(i!==tokens.length||!Number.isFinite(v))throw Error('Invalid result');return v;
}
function appendToCalc(value){if($('calc-input').value==='Error')clearCalc();$('calc-input').value+=value;}
function clearCalc(){$('calc-input').value='';}
function calculateResult(){try{$('calc-input').value=String(Number(evaluateExpression($('calc-input').value).toFixed(2)));}catch{$('calc-input').value='Error';}}
function useResultInAmount(){const v=Number($('calc-input').value);if(Number.isFinite(v)&&v>0)$('amount').value=String(v);}
$('currency-selector').value=selectedCurrency;
$('currency-selector').addEventListener('change',e=>{updateCurrency(e.target.value);renderTemplates();});
$('transaction-search').addEventListener('input',displayTransactions);
$('monthly-budget').value=budgetAmount()?budgetAmount().toFixed(2):'';
$('monthly-budget').addEventListener('change',()=>{const v=Number($('monthly-budget').value);if(Number.isFinite(v)&&v>=0){localStorage.setItem('monthlyBudget',String(v));localStorage.setItem('monthlyBudgetCurrency',selectedCurrency);updateBudgetProgress();}});
const dark=localStorage.getItem('darkMode');
document.body.classList.toggle('dark-mode',dark===null?matchMedia('(prefers-color-scheme: dark)').matches:dark==='true');
$('theme-switch').addEventListener('click',()=>{document.body.classList.toggle('dark-mode');localStorage.setItem('darkMode',String(document.body.classList.contains('dark-mode')));updateUI();});
updateUI();renderTemplates();
