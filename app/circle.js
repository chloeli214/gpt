(()=>{const M=ML,{T,btn}=M; M.inboxCount=async()=>null;
const info=()=>M.phonePage(T('Free edition','免費版'),'<section class="panel">'+M.art('bear','wave')+
'<h2>'+T('Progress stays here','進度保留在這裡')+'</h2><p>'+T('This pass belongs to this browser. The original site has separate progress. Friends, automatic sync and live AI are unavailable here.','護照只存在這個瀏覽器，與原網站的進度分開。這裡不提供好友、自動同步及即時 AI 服務。')+'</p>'+
'<p>'+T('Keep an encrypted backup in Files. Restoring replaces progress for the selected pass. It does not merge two passes.','請將加密備份儲存至「檔案」。還原會取代所選護照的進度，無法合併兩本護照。')+'</p>'+
btn('go','drive',T('Encrypted backup','加密備份'),'btn primary')+btn('go','studyroom',T('Study room','自習室'),'btn outline')+'</section>');
M.route('circle',info);M.route('sync',info)})();