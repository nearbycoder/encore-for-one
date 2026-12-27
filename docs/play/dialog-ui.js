import {icon} from './icons.js';
export const $=id=>document.getElementById(id);
export const btn=(action,label,style='',attr='')=>'<button type="button" class="button '+style+'" data-action="'+action+'" '+attr+'>'+label+'</button>';
export const nav=(action,label,ic,sub='',attr='')=>'<button class="menu-row" data-action="'+action+'" '+attr+'>'+icon(ic,23)+'<span><strong>'+label+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+icon('chevron',17)+'</button>';
export const sel=b=>b?' aria-pressed="true"':' aria-pressed="false"';
export const dis=b=>b?' disabled':'';
export const val=v=>' data-value="'+v+'"';
export const mask=(el,caption,iconName)=>'<button class="round tool" data-action="'+el+'" aria-label="'+caption+'">'+icon(iconName)+'</button>';
export const detail=(name,fee)=>'<div class="receipt-line"><span>'+name+'</span><b>'+fee+'</b></div>';
export const foot=(...els)=>'<div class="sheet-actions">'+els.join('')+'</div>';
export const tab=(act,n,label,yes,extra='')=>'<button class="tab" data-action="'+act+'" '+val(n)+sel(yes)+extra+'>'+label+'</button>';
export const progress=(v,goal)=>'<span class="meter"><i style="width:'+Math.min(100,(v/Math.max(goal,1))*100)+'%"></i></span>';
export const switchBtn=(action,key,label,on,hint='',disabled=false)=>'<button class="choice" data-action="'+action+'" data-key="'+key+'" role="switch" aria-checked="'+on+'"'+dis(disabled)+'><span>'+label+(hint?'<small>'+hint+'</small>':'')+'</span><i aria-hidden="true"></i></button>';
export const link=(path,label,ic='next')=>'<a class="button plain" href="'+path+'" rel="noopener" target="_blank">'+label+icon(ic,17)+'</a>';
export const stars=n=>'<span class="stars" aria-label="'+n+' marks">'+[1,2,3].map(i=>'<i class="'+(i>n?'vacant':'')+'">'+icon('star',15)+'</i>').join('')+'</span>';
export const price=n=>'<span class="currency">'+icon('clap',17)+n+'</span>';
export const focusId=()=>document.activeElement?.dataset?.focus;
export function refocus(id){
  const el=[...document.querySelectorAll('#panel [data-focus]')].find(x=>x.dataset.focus===id);
  if(!el||el.disabled)return;
  el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});
}
