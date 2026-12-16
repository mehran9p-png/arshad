'use strict';
globalThis.TarazFinance=(()=>{
 const check=(ok,message='ورودی را بررسی کنید.')=>{if(!ok)throw RangeError(message)};
 function number(s){
  let t=String(s).trim().replace(/[۰-۹]/g,x=>x.charCodeAt(0)-1776).replace(/[٠-٩]/g,x=>x.charCodeAt(0)-1632).replace(/٫/g,'.').replace(/−/g,'-');
  check(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)&&Number.isFinite(+t),'در هر کادر عدد معتبر وارد کنید.');
  return +t;
 }
 function flows(s){
  const a=String(s).trim().split(/[\s,،;؛]+/).map(number);
  check(a.length>=2&&a.length<=1001,'از دو تا هزار و یک جریان نقدی وارد کنید.');
  return a;
 }
 function pv(cash,r){
  check(Number.isFinite(r)&&r>-1,'نرخ باید بیشتر از منفی صد درصد باشد.');
  return cash.reduceRight((p,c)=>p/(1+r)+c,0);
 }
 function irr(cash){
  check(cash[0]<0&&cash.slice(1).every(c=>c>=0)&&cash.some(c=>c>0),'حل یکتا برای یک پرداخت اولیه و سپس دریافتی‌های نامنفی با حداقل یک دریافتی مثبت است.');
  let lo=-1,hi=1;
  while(pv(cash,hi)>0){hi*=2;check(hi<1e12,'نرخ از بازهٔ حل خارج است.')}
  for(let i=0;i<140;i++){
   const r=(lo+hi)/2;
   if(r===lo||r===hi)break;
   if(pv(cash,r)>0)lo=r;else hi=r;
  }
  const r=(lo+hi)/2;
  check(r>-1&&Math.abs(pv(cash,r))<=Math.abs(cash[0])*1e-8,'دقت عددی برای این جریان‌ها کافی نیست.');
  return r;
 }
 function bond(face,coupon,years,m){
  check(face>0&&coupon>=0&&[1,2,4,12].includes(m)&&years>0&&Number.isInteger(years*m)&&years*m<=1200,'ارزش اسمی مثبت، نرخ کوپن نامنفی، تعداد پرداخت در سال ۱، ۲، ۴ یا ۱۲ و تعداد کل دوره‌ها عدد صحیح بین ۱ و ۱۲۰۰ باشد.');
  const cash=Array(years*m+1).fill(face*(coupon/100)/m);cash[0]=0;cash[cash.length-1]+=face;
  return cash;
 }
 function duration(cash,y,m){
  const r=y/100/m,price=pv(cash,r);
  check(price>0);
  let d=0,cx=0;
  for(let t=1;t<cash.length;t++){
    const weight=cash[t]/(1+r)**t/price;
    d+=weight*t/m;
    cx+=t*(t+1)*weight/(m*(1+r))**2;
  }
  return {'قیمت':price,'مدت مکالی (سال)':d,'مدت تعدیل‌شده (سال)':d/(1+r),'تحدب (سال²)':cx};
 }
 function weighted(scores,subjects){
  check(scores.length===subjects.length&&subjects.length>0&&subjects.every(s=>s.weight>0));
  check(scores.every(v=>Number.isFinite(v)&&v>=-100/3-1e-9&&v<=100),'درصد هر درس باید بین منفی یک‌سومِ صد و صد باشد.');
  return scores.reduce((a,c,i)=>a+c*subjects[i].weight,0)/subjects.reduce((a,c)=>a+c.weight,0);
 }
 const common=[['ارزش اسمی',1000],['نرخ کوپن سالانه (٪)',12],['سال تا سررسید',3],['پرداخت در سال',2]],rate=['بازده اسمی سالانه (٪)',10],cash=['جریان‌ها از زمان صفر','-1000, 400, 450, 500'];
 const cards=[
 ['ارزش زمانی پول','TVM · FV = PV(1 + r)ⁿ','مبلغ را یک بار در زمان صفر و یک بار در پایان دوره فرض کنید. واحد زمان نرخ و تعداد دوره‌ها یکسان است.',[['مبلغ',1000],['نرخ هر دوره (٪)',10],['تعداد دوره',3]],(v,r,n)=>{
  check(n>=0&&Number.isInteger(n)&&r>-100,'دوره باید صحیح و نامنفی و نرخ بیشتر از منفی صد درصد باشد.');
  const f=(1+r/100)**n;return {'ارزش آتی مبلغ امروز':v*f,'ارزش فعلی مبلغ آینده':v/f};
 }],
 ['ارزش فعلی خالص','NPV = Σ CFₜ / (1 + r)ᵗ','اولین عدد برای امروز است. پرداخت را منفی بزنید و جریان‌ها را با ویرگول جدا کنید.',[cash,['نرخ تنزیل هر دوره (٪)',10]],(c,r)=>({'ارزش فعلی خالص':pv(c,r/100)})],
 ['نرخ بازده داخلی','IRR → NPV(r) = 0','فاصلهٔ جریان‌ها برابر است. برای جلوگیری از ابهام چند ریشه، فقط یک پرداخت در ابتدا و سپس دریافت‌ها پذیرفته می‌شود.',[cash],c=>({'بازده هر دوره (٪)':100*irr(c)})],
 ['قیمت، مدت و تحدب اوراق','P = Σ PV(CFₜ)   ·   D = Σ (t/m) PV(CFₜ) / P','محاسبه در تاریخ کوپن و پس از پرداخت آن است. نرخ‌ها اسمی‌اند. برای اوراق بدون کوپن، نرخ کوپن را صفر بزنید.',[...common,rate],(f,c,n,m,y)=>duration(bond(f,c,n,m),y,m)],
 ['بازده تا سررسید اوراق','YTM = m × IRR(−P, C, …, C + F)','قیمت در تاریخ کوپن و بازده سالانه اسمی است. تعداد پرداخت سالانه را مطابق قرارداد وارد کنید.',[...common,['قیمت امروز',950]],(f,c,n,m,p)=>{const a=bond(f,c,n,m);a[0]=-p;return {'بازده اسمی سالانه (٪)':100*m*irr(a)}}],
 ['بازده مورد انتظار سهم','CAPM · E(Rᵢ) = Rf + βᵢ × (E(Rm) − Rf)','نرخ بدون ریسک و بازده بازار باید متعلق به یک دوره باشند. بازده بازار را کامل وارد کنید.',[['نرخ بدون ریسک (٪)',8],['بازده بازار (٪)',18],['بتای سهم',1.2]],(r,b,x)=>({'صرف ریسک بازار (٪)':b-r,'بازده مورد انتظار (٪)':r+x*(b-r)})],
 ['نسبت‌های نقدینگی','Current = CA / CL   ·   Quick = (CA − I − Prepaid) / CL','موجودی کالا و پیش‌پرداخت در صورت کسر نسبت آنی نمی‌آیند.',[['دارایی جاری',750],['بدهی جاری',300],['موجودی کالا',200],['پیش‌پرداخت',40]],(a,b,i,p)=>{
  check(b>0&&i>=0&&p>=0&&a>=i+p,'بدهی باید مثبت باشد و مجموع موجودی و پیش‌پرداخت از دارایی جاری بیشتر نشود.');
  return {'نسبت جاری':a/b,'نسبت آنی':(a-i-p)/b};
 }],
 ['نسبت‌های سودآوری','ROA = NI / Avg Assets   ·   ROE = NI / Avg Equity','سود خالص و فروش مربوط به یک دوره و دارایی و حقوق صاحبان سهام میانگین ابتدا و انتهای دوره‌اند.',[['سود خالص',120],['فروش خالص',600],['میانگین دارایی',1000],['میانگین حقوق صاحبان سهام',500]],(n,s,a,e)=>{
  check(s>0&&a>0&&e!==0,'فروش و دارایی مثبت و حقوق صاحبان سهام غیرصفر باشد.');
  return {'حاشیه سود خالص (٪)':100*n/s,'بازده دارایی (٪)':100*n/a,'بازده حقوق صاحبان سهام (٪)':100*n/e};
 }]
 ];
 function run(i,values){
  const card=cards[i];check(values.length===card[3].length);
  const result=card[4](...values.map((v,j)=>card[3][j]===cash?flows(v):number(v)));
  check(Object.values(result).every(Number.isFinite),'نتیجه از محدودهٔ محاسبه خارج است.');
  return result;
 }
 return {number,pv,irr,bond,duration,weighted,cards,run};
})();
