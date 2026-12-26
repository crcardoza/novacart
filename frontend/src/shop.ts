import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export const categories = ['All','Workspace','Audio','Lighting'] as const;
export type Category = typeof categories[number];
export type Status = 'PAID'|'PACKED'|'SHIPPED';
export type Payment = 'APPROVE'|'DECLINE';
export type Role = 'CUSTOMER'|'ADMIN';
type Translation = readonly [string,string];
export const groups: Record<Category,Translation> = {
  All:['All','Todo'], Workspace:['Workspace','Escritorio'], Audio:['Audio','Audio'], Lighting:['Lighting','Iluminación']
};
export const states: Record<Status,Translation> = {
  PAID:['Paid','Pagado'], PACKED:['Packed','Empacado'], SHIPPED:['Shipped','Enviado']
};
export const messages: Record<string,Translation> = {
  DECLINED:['Payment declined. Your cart is unchanged.','Pago rechazado. Tu carrito sigue igual.'],
  STOCK:['Not enough stock. Check your cart.','No hay suficientes unidades. Revisa tu carrito.'],
  STALE:['Inventory or order status changed. Review the latest values.','Cambió el inventario o el pedido. Revisa los datos actuales.'],
  ROLE:['Another tab changed your role. Choose a view again.','Otra pestaña cambió tu rol. Vuelve a elegir una vista.'],
  EXPIRED:['This demo expired. Start a new session.','La demo caducó. Inicia una nueva sesión.'],
  LIMIT:['Demo limit reached (50 orders).','Llegaste al límite de la demo (50 pedidos).'],
  INVALID:['Check the quantity and try again.','Revisa la cantidad e inténtalo de nuevo.'],
  NETWORK:['Unable to confirm. Retry or check Orders.','No se pudo confirmar. Reintenta o consulta Pedidos.'],
  SAVED:['Inventory updated.','Inventario actualizado.'],
  ADDED:['Added to cart.','Se agregó al carrito.']
};
export const details = {
  keys:['Workspace','A compact mechanical keyboard with quiet switches, sculpted keys and a detachable USB-C cable.','Teclado mecánico compacto con interruptores silenciosos, teclas ergonómicas y cable USB-C desmontable.'],
  wave:['Audio','Over-ear wireless headphones with memory foam and a fold-flat headband.','Audífonos inalámbricos de diadema plegable y almohadillas de espuma viscoelástica.'],
  halo:['Lighting','An adjustable desk lamp with a weighted base and three levels of warm light.','Lámpara de escritorio ajustable con base pesada y tres niveles de luz cálida.'],
  orbit:['Workspace','A lightweight wireless mouse with a silent scroll wheel and a soft matte finish.','Ratón inalámbrico ligero con rueda silenciosa y acabado mate suave.'],
  echo:['Audio','A portable speaker with a woven grille, Bluetooth and a rechargeable battery.','Altavoz portátil con rejilla de tela, Bluetooth y batería recargable.'],
  stand:['Workspace','A curved aluminum laptop stand with a ventilated base for laptops up to 16 inches.','Soporte curvo de aluminio con base ventilada para portátiles de hasta 16 pulgadas.']
} as const;
export type Sku = keyof typeof details;
export interface Product {sku:Sku; name:string; stock:number; revision:number; price:number}
export interface Line {sku:Sku; quantity:number}
export interface Order {
  number:number; status:Status; createdAt:number; total:number;
  items:(Line & {price:number})[];
}
export interface Store {role:Role; products:Product[]; orders:Order[]}

@Injectable({providedIn:'root'})
export class ShopApi {
  private http = inject(HttpClient);
  snapshot() {
    return firstValueFrom(this.http.get<Store>('api/store'));
  }
  update(path:'role'|'stock'|'advance', change:object) {
    return firstValueFrom(this.http.post<Store>('api/'+path, change));
  }
  checkout(key:string, payment:Payment, items:Line[]) {
    return firstValueFrom(this.http.post<Order>('api/checkout',{key,payment,items}));
  }
}
