import { Component, input } from '@angular/core';
import { Sku } from './shop';

@Component({
  selector:'product-art',
  standalone:true,
  host:{'aria-hidden':'true'},
  template:`
  <svg viewBox="0 0 320 200" [attr.class]="sku()" xmlns="http://www.w3.org/2000/svg">
    
    <ellipse cx="162" cy="173" rx="85" ry="7" fill="#1a1a16" opacity=".12"/>
    @switch (sku()) {
      @case ('keys') {
        <g transform="translate(160 105) rotate(-12) skewX(9) scale(1 .86) translate(-113 -54)">
          <rect y="10" width="226" height="110" rx="10" fill="#706957"/>
          <rect y="3" width="226" height="110" rx="9" fill="url(#enamel)"/>
          <rect width="226" height="110" rx="9" fill="#f6f2df"/>
          <rect x="7" y="7" width="212" height="96" rx="5" fill="#655e50"/>
          @for(row of [0,1,2,3,4];track row) {
            @for(col of [0,1,2,3,4,5,6,7,8,9,10];track col) {
              <g [attr.transform]="'translate('+(9+19*col)+' '+(8+19*row)+')'">
                <rect width="18" height="18" rx="3" fill="#b3ab9b"/>
                <rect width="18" height="15" rx="3" [attr.fill]="row===0&&col===0||row===2&&col===10?'#ed6b3f':(row===0||col===0||col===10?'#c1c8ba':'#fffbee')"/>
                <path d="M4 4h3" stroke="#716b62" stroke-width="1.2"/>
              </g>
            }
          }
          <rect x="66" y="84" width="94" height="16" rx="4" fill="#fdf9ee"/>
        </g>
      }
      @case ('wave') {
        <g transform="rotate(16 160 105)">
          <path d="M99 132C43 -15 277 -15 220 132" fill="none" stroke="url(#ink)" stroke-width="19"/>
          <path d="M88 100C74 -7 249 -7 232 100" fill="none" stroke="#798184" stroke-width="3"/>
          @for(side of [1,-1];track side) {
            <g [attr.transform]="'translate(160 105) scale('+side+' 1) translate(-160 -105) rotate(-17 106 131)'">
              <rect x="95" y="88" width="43" height="89" rx="20" fill="url(#ink)"/>
              <rect x="82" y="91" width="38" height="81" rx="18" fill="#131b1b"/>
              <rect x="74" y="93" width="38" height="77" rx="19" fill="url(#ink)" stroke="#697474"/>
              <path d="M93 138v-14l7 14v-14" stroke="#e9e4da" stroke-width="2" fill="none"/>
            </g>
          }
        </g>
      }
      @case ('halo') {
        <ellipse cx="137" cy="167" rx="52" ry="9" fill="#ac371c"/>
        <ellipse cx="137" cy="162" rx="52" ry="9" fill="url(#brick)"/>
        <path d="M137 161L108 79 171 34 190 51" stroke="#993719" stroke-width="10" fill="none"/>
        <path d="M135 160L106 78 169 32 188 49" stroke="#ed683e" stroke-width="6" fill="none"/>
        <circle cx="108" cy="78" r="9" fill="url(#brick)"/>
        <g transform="rotate(-30 192 62)">
          <rect x="172" y="40" width="40" height="26" rx="9" fill="#b44123"/>
          <path d="M142 99Q147 50 192 50T242 99Z" fill="url(#brick)"/>
          <ellipse cx="192" cy="99" rx="50" ry="9" fill="#fff6d7"/>
        </g>
      }
      @case ('orbit') {
        <g transform="rotate(32 160 111)">
          <rect x="111" y="37" width="101" height="143" rx="49" fill="#8c887e"/>
          <rect x="106" y="29" width="101" height="143" rx="49" fill="url(#enamel)"/>
          <path d="M156 29v66M108 93q48 8 96 0" stroke="#a59f91" fill="none" stroke-width="2"/>
          <rect x="150" y="51" width="12" height="25" rx="6" fill="url(#ink)"/>
          <circle cx="156" cy="133" r="5" fill="#9a9487"/>
        </g>
      }
      @case ('echo') {
        <rect x="96" y="30" width="128" height="146" rx="32" fill="url(#ink)"/>
        <rect x="96" y="40" width="128" height="134" rx="30" fill="url(#mesh)"/>
        <ellipse cx="160" cy="44" rx="61" ry="18" fill="#3c4546"/>
        <ellipse cx="160" cy="43" rx="54" ry="14" fill="#20292a" stroke="#a9ccc7" stroke-width="2"/>
        <path d="M137 43h7m32 0h7m-3 -3v6" stroke="#ece9db" stroke-width="2"/>
        <rect x="149" y="119" width="22" height="22" rx="3" fill="#f16e39"/>
        <path d="M156 135v-10l8 10v-10" stroke="#fff" stroke-width="2" fill="none"/>
      }
      @case ('stand') {
        <path d="M55 140l141 -19 68 32 -157 24z" fill="url(#enamel)" stroke="#948f84" stroke-width="3"/>
        <path d="M75 57l96 -18 40 94 -96 14z" fill="#a6a396"/>
        <path d="M84 62l91 -18 32 84 -90 13z" fill="url(#enamel)"/>
        <path d="M55 61l143 -30 64 50 -147 24z" fill="url(#enamel)" stroke="#948f84" stroke-width="3"/>
        <path d="M98 65l86 -18 26 20 -87 17z" fill="#817f77"/>
        <path d="M115 96v10l31 -5v-9m88 -16v9l28 -4v-9" fill="none" stroke="#85857a" stroke-width="6"/>
      }
    }
  </svg>`
})
export class ProductArt {
  sku=input.required<Sku>();
}

