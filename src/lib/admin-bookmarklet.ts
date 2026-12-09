/**
 * BOOKMARKLET DE 1 CLIQUE — "CAPTURAR NO pescaoferta.com"
 * ---------------------------------------------------------------------------
 * Roda na aba aberta do navegador da Graziela (DOM vivo, já renderizado e
 * autenticado no navegador dela — funciona em Mercado Livre, Amazon, KaBuM!,
 * Magalu, Shopee, Udemy, Steam e qualquer loja, sem contorno de CAPTCHA).
 * Extrai título, preços, imagens de alta resolução do parceiro, frete,
 * parcelamento e destaques e envia diretamente para `/admin/captura#clip=...`.
 */

import type { OfferDraftPayload } from "@/domain/admin/types";

export function buildCaptureBookmarkletHref(adminOrigin: string): string {
  const safeOrigin = adminOrigin.replace(/\/+$/, "");

  const scriptBody = `(function(){
try{
  var q=function(s){return document.querySelector(s);};
  var qa=function(s){return Array.prototype.slice.call(document.querySelectorAll(s));};
  var txt=function(s){var e=q(s);return e?(e.textContent||'').replace(/\\s+/g,' ').trim():'';};
  var meta=function(p){var e=q('meta[property="'+p+'"],meta[name="'+p+'"]');return e?(e.getAttribute('content')||'').trim():'';};
  var parseBr=function(v){
    if(!v)return null;
    var c=String(v).replace(/[^0-9.,]/g,'').trim();
    if(!c)return null;
    if(/\\d,\\d{1,2}$/.test(c))c=c.replace(/\\./g,'').replace(',','.');
    else if(/\\d\\.\\d{1,2}$/.test(c))c=c.replace(/,/g,'');
    else c=c.replace(/[.,]/g,'');
    var n=Number(c);
    return isFinite(n)&&n>0?Math.round(n*100)/100:null;
  };
  var absHttps=function(u){
    if(!u||typeof u!=='string')return null;
    var t=u.trim();
    if(!t||t.indexOf('data:')===0)return null;
    try{
      var r=new URL(t,location.href);
      if(r.protocol==='http:')r.protocol='https:';
      return r.protocol==='https:'?r.toString():null;
    }catch(e){return null;}
  };
  var imgs=[];
  var addImg=function(u){
    var h=absHttps(u);
    if(!h||imgs.indexOf(h)!==-1)return;
    if(/sprite|icon|logo|favicon|badge|pixel|blank\\.gif|1x1/i.test(h))return;
    imgs.push(h);
  };
  var name=txt('.ui-pdp-title')||txt('#productTitle')||meta('og:title')||txt('h1')||document.title||'';
  name=name.replace(/\\s*[:|\\-–—]\\s*(Mercado\\s*Livre|Amazon\\.com\\.br|KaBuM!?|Magazine\\s*Luiza|Magalu).*$/i,'').trim();
  var cp=null,op=null;
  var ldEls=qa('script[type="application/ld+json"]');
  for(var i=0;i<ldEls.length;i++){
    try{
      var j=JSON.parse(ldEls[i].textContent||'{}');
      var list=Array.isArray(j)?j:(j['@graph']||[j]);
      for(var k=0;k<list.length;k++){
        var it=list[k];
        if(!it||typeof it!=='object')continue;
        if(it.image){
          var arr=Array.isArray(it.image)?it.image:[it.image];
          for(var m=0;m<arr.length;m++)addImg(typeof arr[m]==='string'?arr[m]:(arr[m]&&arr[m].url));
        }
        var off=Array.isArray(it.offers)?it.offers[0]:it.offers;
        if(off&&!cp)cp=parseBr(off.price||off.lowPrice);
        if(off&&off.highPrice&&!op)op=parseBr(off.highPrice);
      }
    }catch(e){}
  }
  if(!cp){
    var mlf=txt('.ui-pdp-price__second-line .andes-money-amount__fraction')||txt('.ui-pdp-price__main-container .andes-money-amount:not(s) .andes-money-amount__fraction');
    var mlc=txt('.ui-pdp-price__second-line .andes-money-amount__cents')||txt('.ui-pdp-price__main-container .andes-money-amount:not(s) .andes-money-amount__cents');
    if(mlf)cp=parseBr(mlc?mlf+','+mlc:mlf);
  }
  if(!cp){
    var ptp=q('#corePriceDisplay_desktop_feature_div .priceToPay,#apex_desktop .priceToPay,.a-price.priceToPay');
    if(ptp){
      var off=ptp.querySelector('.a-offscreen');
      cp=parseBr(off&&off.textContent);
      if(!cp){
        var wh=ptp.querySelector('.a-price-whole');
        var fr=ptp.querySelector('.a-price-fraction');
        if(wh&&wh.textContent){
          var whole=wh.textContent.replace(/[^0-9.]/g,'').replace(/\\.$/,'');
          var frac=(fr&&fr.textContent?fr.textContent.replace(/\\D/g,''):'00')||'00';
          if(whole)cp=parseBr(whole+','+frac.slice(0,2));
        }
      }
    }
  }
  if(!cp){
    var amzP=txt('#corePrice_feature_div .a-offscreen')||txt('#desktop_buybox .a-price .a-offscreen')||txt('#buybox .a-price .a-offscreen')||txt('.apexPriceToPay .a-offscreen')||txt('#price_inside_buybox');
    if(amzP)cp=parseBr(amzP);
  }
  if(!cp){
    var twEl=q('#twister-plus-price-data-price');
    if(twEl)cp=parseBr(twEl.getAttribute('value'));
  }
  if(!cp){
    var kbP=txt('[data-testid="price-value"]')||txt('.finalPrice');
    if(kbP)cp=parseBr(kbP);
  }
  if(!cp)cp=parseBr(meta('product:price:amount'));
  if(!op){
    var mloEl=q('.ui-pdp-price__original-value s.andes-money-amount,s.andes-money-amount');
    if(mloEl){
      var mloF=mloEl.querySelector('.andes-money-amount__fraction');
      var mloC=mloEl.querySelector('.andes-money-amount__cents');
      if(mloF&&mloF.textContent)op=parseBr(mloC&&mloC.textContent?mloF.textContent+','+mloC.textContent:mloF.textContent);
    }
  }
  if(!op){
    var amzOp=txt('#corePriceDisplay_desktop_feature_div .basisPrice .a-offscreen')||txt('#corePrice_feature_div .basisPrice .a-offscreen')||txt('#apex_desktop .basisPrice .a-offscreen')||txt('#listPrice');
    if(amzOp)op=parseBr(amzOp);
  }
  if(!op){
    var kbOp=txt('[data-testid="price-original"]');
    if(kbOp)op=parseBr(kbOp);
  }
  if(!cp||(op&&op<=cp))op=null;
  var land=q('#landingImage');
  if(land){
    try{
      var dyn=JSON.parse(land.getAttribute('data-a-dynamic-image')||'{}');
      Object.keys(dyn).sort(function(a,b){return (dyn[b][0]*dyn[b][1])-(dyn[a][0]*dyn[a][1]);}).forEach(addImg);
    }catch(e){}
    addImg(land.getAttribute('data-old-hires'));
    addImg(land.getAttribute('src'));
  }
  qa('.ui-pdp-gallery__figure img,.ui-pdp-image').forEach(function(im){
    addImg(im.getAttribute('data-zoom'));
    addImg(im.getAttribute('src'));
  });
  addImg(meta('og:image:secure_url')||meta('og:image'));
  qa('img').forEach(function(im){
    if(imgs.length>=8)return;
    var r=im.getBoundingClientRect();
    if(r.width>=180&&r.height>=180){
      addImg(im.getAttribute('data-zoom')||im.getAttribute('data-old-hires')||im.getAttribute('data-src')||im.currentSrc||im.src);
    }
  });
  var hl=[];
  qa('#feature-bullets li,.ui-pdp-features__item,.ui-vpp-highlighted-specs__features-list li').forEach(function(li){
    if(hl.length>=6)return;
    var t=(li.textContent||'').replace(/\\s+/g,' ').trim();
    if(t.length>=6&&t.length<=200)hl.push(t);
  });
  var data={
    url:location.href,
    name:name.slice(0,240),
    description:(meta('og:description')||meta('description')||'').slice(0,1200),
    currentPrice:cp,
    originalPrice:op,
    imageUrl:imgs[0]||'',
    gallery:imgs.slice(1,8),
    highlights:hl,
    sellerName:(txt('.ui-pdp-seller__header__title')||txt('#sellerProfileTriggerId')||'').slice(0,120),
    installmentsInfo:(txt('.ui-pdp-payment--md')||'').slice(0,180),
    freeShipping:/frete\\s+gr[aá]tis|chegar[aá]\\s+gr[aá]tis/i.test(document.body?document.body.innerText.slice(0,12000):'')
  };
  var json=JSON.stringify(data);
  var b64=btoa(unescape(encodeURIComponent(json)));
  window.open('${safeOrigin}/admin/captura#clip='+encodeURIComponent(b64),'_blank','noopener');
}catch(err){
  alert('Erro ao capturar dados da pagina: '+err);
}
})();`;

  return `javascript:${scriptBody.replace(/\s*\n\s*/g, "")}`;
}

export interface DecodedBrowserClip {
  readonly url: string;
  readonly clip: Partial<OfferDraftPayload>;
}

export function decodeBrowserClipHash(hash: string): DecodedBrowserClip | null {
  if (!hash || !hash.startsWith("#clip=")) return null;
  try {
    const encoded = decodeURIComponent(hash.slice(6));
    const json = decodeURIComponent(escape(atob(encoded)));
    const raw = JSON.parse(json) as Record<string, unknown>;

    const url = typeof raw.url === "string" ? raw.url.trim() : "";
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (!url && !name) return null;

    const currentPrice =
      typeof raw.currentPrice === "number" &&
      Number.isFinite(raw.currentPrice) &&
      raw.currentPrice > 0
        ? raw.currentPrice
        : null;
    const originalPrice =
      typeof raw.originalPrice === "number" &&
      Number.isFinite(raw.originalPrice) &&
      currentPrice !== null &&
      raw.originalPrice > currentPrice
        ? raw.originalPrice
        : null;

    const imageUrl = typeof raw.imageUrl === "string" ? raw.imageUrl.trim() : "";
    const gallery = Array.isArray(raw.gallery)
      ? raw.gallery
          .filter((u): u is string => typeof u === "string" && u.startsWith("https://"))
          .slice(0, 8)
      : [];
    const highlights = Array.isArray(raw.highlights)
      ? raw.highlights
          .filter((h): h is string => typeof h === "string" && h.trim().length > 0)
          .slice(0, 10)
      : [];

    const clip: Partial<OfferDraftPayload> = {
      ...(name ? { name } : {}),
      ...(typeof raw.description === "string" && raw.description.trim()
        ? { description: raw.description.trim() }
        : {}),
      ...(currentPrice !== null ? { currentPrice } : {}),
      ...(originalPrice !== null ? { originalPrice } : {}),
      ...(imageUrl.startsWith("https://") ? { imageUrl, imageAlt: name } : {}),
      ...(gallery.length > 0 ? { gallery } : {}),
      ...(highlights.length > 0 ? { highlights } : {}),
      ...(typeof raw.sellerName === "string" && raw.sellerName.trim()
        ? { sellerName: raw.sellerName.trim() }
        : {}),
      ...(typeof raw.installmentsInfo === "string" && raw.installmentsInfo.trim()
        ? { installmentsInfo: raw.installmentsInfo.trim() }
        : {}),
      ...(raw.freeShipping === true ? { freeShipping: true } : {}),
    };

    return { url, clip };
  } catch {
    return null;
  }
}
