(()=> {
 const practice=document.getElementById('practice');
 const back=practice.querySelector('[data-return-to-lesson]');
 const isPlain=e=>e.button===0&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey;
 function isProblem(id){
   const node=document.getElementById(id.replace(/^#/,''));
   return !!node && (node===practice||practice.contains(node));
 }
 document.addEventListener('click',e=>{
   const link=e.target.closest('a[href]');
   if(!link||!isPlain(e)||e.defaultPrevented||link.origin!==location.origin)return;
   if(link===back){
     if(history.state?.lessonPracticeReturn){
       e.preventDefault();history.back();
     }else if(isProblem(location.hash)&&document.referrer){
       const ref=new URL(document.referrer);
       if(ref.origin===location.origin&&window.controlCourse?.some(c=>ref.pathname.endsWith('/'+c.file+'.html'))&&history.length>1){
         e.preventDefault();history.back();
       }
     }
     return;
   }
   if(link.pathname!==location.pathname||!isProblem(link.hash))return;
   const target=document.getElementById(link.hash.slice(1));
   e.preventDefault();
   const fromPractice=(isProblem(location.hash)||practice.getBoundingClientRect().top<=92)&&history.state?.lessonPracticeReturn;
   if(!fromPractice){
     history.replaceState({...history.state,lessonReadingY:scrollY},'',location.href);
     history.pushState({lessonPracticeReturn:true},'',link.hash);
   }else history.replaceState({lessonPracticeReturn:true},'',link.hash);
   target.scrollIntoView();back.focus({preventScroll:true});
 });
 window.addEventListener('popstate',e=>{
    const pos=e.state?.lessonReadingY;
    if(typeof pos==='number')requestAnimationFrame(()=>scrollTo(0,pos));
 });
})();
