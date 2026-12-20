/* Identify direct routes before the first paint. Keep the welcome screen independent. */
(function(){
 var path=location.pathname.replace(/\/$/,'')||'/',temporary=false,stamp=0;
 try{stamp=Number(sessionStorage.getItem('tr-home-nav'));temporary=stamp>0&&Date.now()-stamp<30000}catch(e){}
 var query=new URLSearchParams(location.search),keys=Array.from(query.keys());
 var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
 var direct=path!=='/controls'&&(path!=='/'||keys.some(function(k){return k!=='revision'})||!!location.hash||temporary||window.parent!==window||nav&&nav.type==='back_forward');
 if(direct)document.documentElement.classList.add('tr-direct-entry');
})();
