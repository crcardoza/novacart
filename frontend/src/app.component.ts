import {SelectModule} from 'primeng/select';
import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { categories, Category, details, groups, messages, states, Order, Payment, Product, ShopApi, Sku, Store } from './shop';
import { ProductArt } from './product-art';

type View = 'store'|'product'|'cart'|'payment'|'orders'|'invoice'|'admin';
const shared = /(^|\.)carlosrcardoza\.uk$/.test(location.hostname);

@Component({
  selector:'nova-app', standalone:true, imports:[SelectModule,FormsModule,ProductArt],
  templateUrl:'./app.component.html'
})
export class AppComponent {
  private api=inject(ShopApi);
  readonly categories=categories;
  readonly groups=groups;
  readonly details=details;
  readonly states=states;
  readonly messages=messages;
  readonly store=signal<Store>({role:'CUSTOMER',products:[],orders:[]});
  readonly busy=signal(false);
  readonly es=signal(false);
  readonly message=signal('');
  readonly view=signal<View>('store');
  readonly invoice=signal<Order|null>(null);

  orderBy=0;
  get sorting(){
    return [{label:this.t('Featured','Destacados'),value:0},
      {label:this.t('Price: low to high','Precio: menor a mayor'),value:1},
      {label:this.t('Price: high to low','Precio: mayor a menor'),value:-1}];
  }
  query='';
  category:Category='All';
  selected:Sku='keys';
  quantities:Partial<Record<Sku,number>>={};
  private attempt?:string;

  constructor() {
    this.syncLanguage();
    this.refresh();
  }
  @HostListener('window:focus')
  @HostListener('window:pageshow')
  @HostListener('window:storage')
  syncLanguage() {
    this.setLanguage(shared ? document.cookie.split('; ').includes('cc_lang=es') : localStorage.getItem('cc_lang')==='es');
  }
  setLanguage(es:boolean) {
    this.es.set(es);
    document.documentElement.lang=es?'es':'en';
    document.title='NovaCart · '+this.t('Studio essentials','Accesorios de estudio');
  }
  toggle() {
    this.setLanguage(!this.es());
    const lang=document.documentElement.lang;
    if(shared) document.cookie=`cc_lang=${lang}; Path=/; Domain=carlosrcardoza.uk; Max-Age=31536000; SameSite=Lax; Secure`;
    else localStorage.setItem('cc_lang',lang);
  }
  t(en:string,es:string) { return this.es()?es:en; }
  text(pair:readonly [string,string]) { return this.t(...pair); }
  money(cents:number) {
    return new Intl.NumberFormat(this.t('en-US','es-US'),{style:'currency',currency:'USD'}).format(cents/100);
  }
  date(time:number) {
    return new Date(time).toLocaleString(this.t('en-US','es-US'),{dateStyle:'medium',timeStyle:'short'});
  }
  product(sku:Sku) { return this.store().products.find(p=>p.sku===sku); }
  get matches() {
    const found=this.store().products.filter(p=>(this.category==='All'||this.category===details[p.sku][0])
      && p.name.toLowerCase().includes(this.query.trim().toLowerCase()));
    return this.orderBy?found.sort((a,b)=>this.orderBy*(a.price-b.price)):found;
  }
  get cart() {
    return this.store().products.map(p=>({...p,quantity:this.quantity(p.sku)})).filter(p=>p.quantity>0);
  }
  get count() { return this.cart.reduce((n,p)=>n+p.quantity,0); }
  get total() { return this.cart.reduce((n,p)=>n+p.quantity*p.price,0); }
  get canPay() { return this.count>0 && this.cart.every(p=>p.quantity<=p.stock); }
  quantity(sku:Sku) { return this.quantities[sku]??0; }
  full(p:Product) { return this.quantity(p.sku)>=Math.min(50,p.stock); }
  change(p:Product,step:number) {
    if(step>0 && this.full(p)) return;
    this.quantities[p.sku]=Math.max(0,this.quantity(p.sku)+step);
    this.attempt=undefined;
    this.message.set(this.view()!=='cart'?'ADDED':'');
  }
  show(view:View) {
    this.view.set(view);
    this.message.set('');
    window.scrollTo(0,0);
  }
  open(sku:Sku) {
    this.selected=sku;
    this.show('product');
  }
  receipt(order:Order) {
    this.invoice.set(order);
    this.show('invoice');
  }
  print() { window.print(); }
  private errorCode(error:unknown):string {
    if(!(error instanceof HttpErrorResponse)) return 'NETWORK';
    return error.error?.code || (error.status===400?'INVALID':'NETWORK');
  }
  private async run(action:()=>Promise<void>) {
    if(this.busy()) return;
    this.busy.set(true);
    this.message.set('');
    try { await action(); }
    catch(e) {
      const code=this.errorCode(e);
      this.message.set(Object.hasOwn(messages,code)?code:'NETWORK');
      if(['STALE','ROLE','STOCK'].includes(code)) {
        try { this.store.set(await this.api.snapshot()); }
        catch { this.message.set('NETWORK'); }
      }
    } finally { this.busy.set(false); }
  }
  refresh() {
    this.run(async()=>{
      const shop=await this.api.snapshot();
      this.store.set(shop);
      this.show(shop.role==='ADMIN'?'admin':'store');
    });
  }
  visit(view:'store'|'orders'|'cart'|'admin') {
    this.run(async()=>{
      const role=view==='admin'?'ADMIN':'CUSTOMER';
      const shop=role===this.store().role ? await this.api.snapshot() : await this.api.update('role',{role});
      this.store.set(shop);
      if(shop.role!==role) this.store.set(await this.api.update('role',{role}));
      this.show(view);
    });
  }
  save(p:Product,value:number) {
    if(!Number.isInteger(value)||value<0||value>999) {
      this.message.set('INVALID');
      return;
    }
    this.run(async()=>{
      this.store.set(await this.api.update('stock',{sku:p.sku,stock:value,revision:p.revision}));
      this.message.set('SAVED');
    });
  }
  advance(order:Order) {
    this.run(async()=>{
      const status=order.status==='PAID'?'PACKED':'SHIPPED';
      this.store.set(await this.api.update('advance',{number:order.number,status}));
    });
  }
  pay(payment:Payment) {
    if(!this.canPay) return;
    this.run(async()=>{
      this.attempt??=crypto.randomUUID();
      const lines=this.cart.map(({sku,quantity})=>({sku,quantity}));
      const order=await this.api.checkout(this.attempt,payment,lines);
      this.attempt=undefined;
      this.quantities={};
      this.receipt(order);
      this.store.set(await this.api.snapshot());
    });
  }
}
