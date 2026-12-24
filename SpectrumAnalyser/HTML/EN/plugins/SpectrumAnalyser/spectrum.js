// Never accept a cached reply from the plugin: each request gets a unique address.
function saFetch(url){return fetch(url+(url.indexOf('?')<0?'?':'&')+'_='+Date.now(),{cache:'no-store'});}
(function() {
  window.saBoot=function() {
    var wrapper=document.getElementById('sa-wrapper');if(!wrapper||wrapper.dataset.booted==='1')return;wrapper.dataset.booted='1';var ex=document.createElement('script');ex.src='/plugins/SpectrumAnalyser/extras.js?v='+Date.now();ex.async=false;document.head.appendChild(ex);var cn=document.createElement('script');cn.src='/plugins/SpectrumAnalyser/candy.js?v='+Date.now();cn.async=false;document.head.appendChild(cn);function getCookie(n) {
      var m=document.cookie.match(new RegExp('(^| )'+n+'=([^;]+)'));return m?decodeURIComponent(decodeURIComponent(m.pop())):'';
    }
    var urlParams=new URLSearchParams(window.location.search);var playerId=urlParams.get('player')||getCookie('Squeezebox-player')||'';var popoutBtn=document.getElementById('sa-popout-btn'),backBtn=document.getElementById('sa-back-btn'),dockBtn=document.getElementById('sa-dock-btn');function redockOpener(force) {
      try {
        if(!window.opener||window.opener.closed)return;var op=window.opener;var el=op.Ext&&op.Ext.get('browsedbList');if(!el) {
          if(force)op.location.href='/plugins/SpectrumAnalyser/index.html';return;
        }
        var html=el.dom?el.dom.innerHTML:'';var onAlbum=html.indexOf('Items 1 to')!==-1||html.indexOf('browsedbHeader')!==-1;if(!force&&onAlbum)return;el.update('');el.load( {
          url:'plugins/SpectrumAnalyser/index.html',scripts:true
        }
        );if(op.SqueezeJS&&op.SqueezeJS.UI&&op.SqueezeJS.UI.setBrowseTitle)op.SqueezeJS.UI.setBrowseTitle('Spectrum Analyser');
      }
      catch(e) {
      }
    }
    if(window.opener) {
      document.documentElement.style.overflow='hidden';document.body.style.overflow='hidden';document.body.style.margin='0';wrapper.classList.add('sa-standalone');if(popoutBtn)popoutBtn.style.display='none';if(backBtn)backBtn.style.display='none';if(dockBtn)dockBtn.style.display='inline-flex';window.saDockBack=function() {
        window.removeEventListener('beforeunload',onPopUnload);redockOpener(true);window.close();
      };function onPopUnload() {
        redockOpener(false);
      }
      window.addEventListener('beforeunload',onPopUnload);
    }
    window.saPopOut=function() {
      var a=document.getElementById('sa-audio');if(a)a.pause();isRunning=false;var url='/plugins/SpectrumAnalyser/index.html'+(playerId?'?player='+encodeURIComponent(playerId):'');window.open(url,'SpectrumAnalyserPopup','width=1280,height=720,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=no');if(window.saBackToMenu)window.saBackToMenu();
    };window.saCmd=function(cmd) {
      if(audioCtx&&audioCtx.state==='suspended'){audioCtx.resume().then(function(){startBtn.style.display='none';});}var pid=playerId;if(!pid) {
        saFetch('/plugins/SpectrumAnalyser/status.json').then(function(r) {
          return r.json();
        }
        ).then(function(d) {
          if(d.player) {
            playerId=d.player;window.saCmd(cmd);
          }
        }
        );return;
      }
      fetch('/jsonrpc.js', {
        method:'POST',headers: {
          'Content-Type':'application/json'
        },body:JSON.stringify( {
          id:1,method:'slim.request',params:[pid,cmd]
        }
        )
      }
      ).then(function() {
        setTimeout(pollStatus,120);
      }
      ).catch(function() {
      }
      );
    };window.saSeek=function(ev) {
      if(!trackDuration)return;var r=ev.currentTarget.getBoundingClientRect(),pct=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width));window.saCmd(['time',String(pct*trackDuration)]);
    };var container=document.getElementById('sa-canvas-container'),canvas=document.getElementById('sa-visualizer'),ctx=canvas.getContext('2d');var audio=document.getElementById('sa-audio'),audioB=new Audio();audioB.crossOrigin='anonymous';audioB.preload='auto';var streamUnsupported=false,isLiveStream=false,fallbackPos=0,fallbackPollAt=0,preloadedId=null,justSwappedId=null,justSwappedAt=0;function bindEnded(el) {
      el.onended=function() {
        if(preloadedId) {
          var nx=preloadedId;preloadedId=null;currentTrackId=nx;justSwappedId=nx;justSwappedAt=Date.now();var tmp=audio;audio=audioB;audioB=tmp;bindEnded(audio);audio.play().catch(function() {
          }
          );
        }
      };
    }
    bindEnded(audio);var startBtn=document.getElementById('sa-start-btn'),coverImg=document.getElementById('sa-cover');var trackInfo=document.getElementById('sa-track-info'),timeEl=document.getElementById('sa-time'),seekFill=document.getElementById('sa-seek-fill'),controlsEl=document.getElementById('sa-controls');var fullCoverImg=new Image();fullCoverImg.crossOrigin='anonymous';var fullCoverLoaded=false,ambR=40,ambG=60,ambB=90;fullCoverImg.onload=function() {
      fullCoverLoaded=true;try {
        var sc=document.createElement('canvas');sc.width=8;sc.height=8;var sctx=sc.getContext('2d');sctx.drawImage(fullCoverImg,0,0,8,8);var d=sctx.getImageData(0,0,8,8).data,r=0,g=0,b=0;for(var k=0;k<d.length;k+=4) {
          r+=d[k];g+=d[k+1];b+=d[k+2];
        }
        ambR=Math.round(r/64);ambG=Math.round(g/64);ambB=Math.round(b/64);
      }
      catch(e) {
        ambR=40;ambG=60;ambB=90;
      }
    };fullCoverImg.onerror=function() {
      fullCoverLoaded=false;
    };var popupWin=null,audioCtx,analyser,analyserL,analyserR,source,gainNode,currentTrackId=null,currentCoverId=null,isRunning=false,isPlayingState=false,trackDuration=0,canvasWidth=800,canvasHeight=300;var cfg= {
      theme:'cyan_purple',bgMode:'charcoal',numBars:64,showPeaks:true,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'off',showSpectrum:true,autoHide:false,showCover:true,showGrid:true,syncOffset:0.30,smoothing:0.08,tiltDb:1.0,minDb:-85,maxDb:-12,customC1:'#ff007f',customC2:'#7928ca',customC3:'#00dfd8',hdArt:true,stereoSplit:'off',showFormat:true,fpsLimit:0,heightColor:0,heightTheme:'rainbow',hiResRange:false,hCol1:'#1db954',hCol2:'#f59e0b',hCol3:'#ef4444',xoverCount:0,xover1:80,xover2:2500,xover3:8000,xCol1:'#00dfd8',xCol2:'#1db954',xCol3:'#7928ca',xCol4:'#ff007f'
    };var peaks=new Array(64).fill(0),peakHoldTimers=new Array(64).fill(0),peaksR=new Array(64).fill(0),peakHoldTimersR=new Array(64).fill(0),vuPeakL=0,vuPeakR=0,vuSmoothL=0,vuSmoothR=0,idleTimer=null,lastSaveTime=0;var stars=new Array();for(var st=0;st<120;st++)stars.push( {
      x:Math.random(),y:Math.random(),z:Math.random()*0.8+0.2
    }
    );function bumpIdle() {
      if(controlsEl)controlsEl.classList.remove('idle-hidden');if(idleTimer)clearTimeout(idleTimer);if(cfg.autoHide&&isRunning&&!document.getElementById('sa-drawer').classList.contains('open')) {
        idleTimer=setTimeout(function() {
          if(cfg.autoHide&&!document.getElementById('sa-drawer').classList.contains('open'))controlsEl.classList.add('idle-hidden');
        },3000);
      }
    }
    wrapper.addEventListener('mousemove',bumpIdle);wrapper.addEventListener('click',bumpIdle);document.addEventListener('click',function(e) {
      var dr=document.getElementById('sa-drawer'),cg=document.getElementById('sa-cog-btn');if(dr&&dr.classList.contains('open')&&!dr.contains(e.target)&&(!cg||!cg.contains(e.target))) {
        dr.classList.remove('open');bumpIdle();
      }
    }
    );var userPresets= {
    };function renderUserPresets() {
      var og=document.getElementById('sa-user-presets');if(!og)return;var cur=document.getElementById('sa-cfg-preset').value;og.innerHTML='';for(var name in userPresets) {
        var o=document.createElement('option');o.value='usr:'+name;o.textContent=name;og.appendChild(o);
      }
      if(cur)document.getElementById('sa-cfg-preset').value=cur;var del=document.getElementById('sa-del-preset');if(del)del.style.display=(document.getElementById('sa-cfg-preset').value.indexOf('usr:')===0?'inline-block':'none');
    }
    function pushUserPresets() {
      saFetch('/plugins/SpectrumAnalyser/save_presets.json', {
        method:'POST',headers: {
          'Content-Type':'application/x-www-form-urlencoded'
        },body:'data='+encodeURIComponent(JSON.stringify(userPresets))
      }
      ).catch(function() {
      }
      );
    }
    window.saSavePreset=function() {
      var nm=prompt('Enter a name for this preset:');if(!nm||!nm.trim())return;nm=nm.trim();window.saSaveCfg();userPresets[nm]=JSON.parse(JSON.stringify(cfg));renderUserPresets();document.getElementById('sa-cfg-preset').value='usr:'+nm;renderUserPresets();pushUserPresets();
    };window.saDeletePreset=function() {
      var v=document.getElementById('sa-cfg-preset').value;if(v.indexOf('usr:')!==0)return;var nm=v.slice(4);if(!confirm('Delete preset "'+nm+'"?'))return;delete userPresets[nm];document.getElementById('sa-cfg-preset').value='';renderUserPresets();pushUserPresets();
    };window.saApplyPreset=function(p) {
      var del=document.getElementById('sa-del-preset');if(del)del.style.display=(p&&p.indexOf('usr:')===0?'inline-block':'none');if(!p)return;var map= {
        art4k: {
          theme:'album_art',bgMode:'art_blur',numBars:512,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'off',showSpectrum:true,showGrid:true,tiltDb:1.0,showFormat:true
        },artTiled: {
          theme:'album_art_tiled',bgMode:'art_tiled',numBars:512,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'off',showSpectrum:true,showGrid:true,tiltDb:1.0,showFormat:true
        },butterfly: {
          theme:'dsotm',bgMode:'oled',numBars:8192,showPeaks:true,peakSpeed:'medium',mirrorMode:true,showScope:true,showStars:false,vuMode:'off',showSpectrum:true,showGrid:false,tiltDb:1.0,showFormat:true
        },studio: {
          theme:'classic_vu',bgMode:'charcoal',numBars:128,showPeaks:true,peakSpeed:'fast',mirrorMode:false,showScope:false,showStars:false,vuMode:'bars',showSpectrum:true,showGrid:true,tiltDb:1.0,showFormat:true
        },scope: {
          theme:'dsotm',bgMode:'oled',numBars:64,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:true,showStars:false,vuMode:'off',showSpectrum:false,showGrid:false,tiltDb:1.0,showFormat:true
        },analog: {
          theme:'fire',bgMode:'amber',numBars:64,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'analog',showSpectrum:false,showGrid:false,tiltDb:1.0,showFormat:true
        },cosmos: {
          theme:'ice',bgMode:'midnight',numBars:256,showPeaks:true,peakSpeed:'slow',mirrorMode:true,showScope:false,showStars:true,vuMode:'off',showSpectrum:true,showGrid:false,tiltDb:1.0,showFormat:true
        }
      };var pr=(p.indexOf('usr:')===0)?userPresets[p.slice(4)]:map[p];if(!pr)return;for(var k in pr)cfg[k]=pr[k];syncDrawer();window.saSaveCfg();document.getElementById('sa-cfg-preset').value=p;if(del)del.style.display=(p.indexOf('usr:')===0?'inline-block':'none');
    };var userDefaultCfg=null;window.saSaveDefault=function() {
      window.saSaveCfg();saFetch('/plugins/SpectrumAnalyser/save_default.json').then(function(r) {
        return r.json();
      }
      ).then(function(d) {
        if(d.userDefault)userDefaultCfg=d.userDefault;var b=document.getElementById('sa-save-def-btn');if(b) {
          var old=b.textContent;b.textContent='Saved!';setTimeout(function() {
            b.textContent=old;
          },1200);
        }
      }
      ).catch(function() {
      }
      );
    };window.saLoadDefault=function() {
      if(!userDefaultCfg)return;for(var k in userDefaultCfg)cfg[k]=userDefaultCfg[k];syncDrawer();window.saSaveCfg();
    };window.saSaveCfg=function() {
      lastSaveTime=Date.now();var prevT=cfg.theme;cfg.theme=document.getElementById('sa-cfg-theme').value;if(cfg.theme!==prevT&&(cfg.theme==='album_art'||cfg.theme==='album_art_tiled')) {
        document.getElementById('sa-cfg-peaks').checked=false;
      }
      cfg.bgMode=document.getElementById('sa-cfg-bg').value;cfg.numBars=parseInt(document.getElementById('sa-cfg-bars').value,10)||64;cfg.vuMode=document.getElementById('sa-cfg-vu').value;cfg.showSpectrum=document.getElementById('sa-cfg-spectrum').checked;cfg.showPeaks=document.getElementById('sa-cfg-peaks').checked;cfg.peakSpeed=document.getElementById('sa-cfg-speed').value;cfg.stereoSplit=document.getElementById('sa-cfg-stereo').value;cfg.mirrorMode=document.getElementById('sa-cfg-mirror').checked;cfg.showScope=document.getElementById('sa-cfg-scope').checked;cfg.showStars=document.getElementById('sa-cfg-stars').checked;cfg.autoHide=document.getElementById('sa-cfg-autohide').checked;cfg.showCover=document.getElementById('sa-cfg-cover').checked;cfg.showGrid=document.getElementById('sa-cfg-grid').checked;cfg.heightColor=parseInt(document.getElementById('sa-cfg-hgrad').value,10)||0;cfg.heightTheme=document.getElementById('sa-cfg-htheme').value;document.getElementById('sa-hgrad-cols').style.display=(cfg.heightColor>0&&cfg.heightTheme==='custom')?'flex':'none';cfg.hiResRange=document.getElementById('sa-cfg-hires').checked;cfg.hCol1=document.getElementById('sa-cfg-hc1').value;cfg.hCol2=document.getElementById('sa-cfg-hc2').value;cfg.hCol3=document.getElementById('sa-cfg-hc3').value;cfg.xoverCount=parseInt(document.getElementById('sa-cfg-xcount').value,10)||0;cfg.xover1=parseInt(document.getElementById('sa-cfg-x1').value,10)||80;cfg.xover2=parseInt(document.getElementById('sa-cfg-x2').value,10)||2500;cfg.xover3=parseInt(document.getElementById('sa-cfg-x3').value,10)||8000;cfg.xCol1=document.getElementById('sa-cfg-xc1').value;cfg.xCol2=document.getElementById('sa-cfg-xc2').value;cfg.xCol3=document.getElementById('sa-cfg-xc3').value;cfg.xCol4=document.getElementById('sa-cfg-xc4').value;cfg.fpsLimit=parseInt(document.getElementById('sa-cfg-fps').value,10)||0;cfg.showFormat=document.getElementById('sa-cfg-fmt').checked;var ov=parseFloat(document.getElementById('sa-cfg-offset').value);if(!isNaN(ov))cfg.syncOffset=ov;var sm=parseFloat(document.getElementById('sa-cfg-smooth').value);if(!isNaN(sm))cfg.smoothing=sm;var tl=parseFloat(document.getElementById('sa-cfg-tilt').value);if(!isNaN(tl))cfg.tiltDb=tl;var mn=parseFloat(document.getElementById('sa-cfg-mindb').value);if(!isNaN(mn))cfg.minDb=mn;var mx=parseFloat(document.getElementById('sa-cfg-maxdb').value);if(!isNaN(mx))cfg.maxDb=mx;cfg.customC1=document.getElementById('sa-cfg-c1').value;cfg.customC2=document.getElementById('sa-cfg-c2').value;cfg.customC3=document.getElementById('sa-cfg-c3').value;cfg.hdArt=document.getElementById('sa-cfg-hdart').checked;document.getElementById('sa-custom-cols').style.display=(cfg.theme==='custom'?'flex':'none');syncXover();applyAnalyserParams();bumpIdle();var qs='theme='+encodeURIComponent(cfg.theme)+'&bgMode='+encodeURIComponent(cfg.bgMode)+'&numBars='+cfg.numBars+'&vuMode='+encodeURIComponent(cfg.vuMode)+'&showSpectrum='+(cfg.showSpectrum?1:0)+'&showPeaks='+(cfg.showPeaks?1:0)+'&peakSpeed='+encodeURIComponent(cfg.peakSpeed)+'&stereoSplit='+encodeURIComponent(cfg.stereoSplit)+'&mirrorMode='+(cfg.mirrorMode?1:0)+'&showScope='+(cfg.showScope?1:0)+'&showStars='+(cfg.showStars?1:0)+'&autoHide='+(cfg.autoHide?1:0)+'&showCover='+(cfg.showCover?1:0)+'&showGrid='+(cfg.showGrid?1:0)+'&syncOffset='+encodeURIComponent(cfg.syncOffset)+'&smoothing='+encodeURIComponent(cfg.smoothing)+'&tiltDb='+encodeURIComponent(cfg.tiltDb)+'&minDb='+encodeURIComponent(cfg.minDb)+'&maxDb='+encodeURIComponent(cfg.maxDb)+'&customC1='+encodeURIComponent(cfg.customC1)+'&customC2='+encodeURIComponent(cfg.customC2)+'&customC3='+encodeURIComponent(cfg.customC3)+'&hdArt='+(cfg.hdArt?1:0)+'&heightColor='+(parseInt(cfg.heightColor,10)||0)+'&hCol1='+encodeURIComponent(cfg.hCol1)+'&hCol2='+encodeURIComponent(cfg.hCol2)+'&hCol3='+encodeURIComponent(cfg.hCol3)+'&xoverCount='+cfg.xoverCount+'&xover1='+cfg.xover1+'&xover2='+cfg.xover2+'&xover3='+cfg.xover3+'&xCol1='+encodeURIComponent(cfg.xCol1)+'&xCol2='+encodeURIComponent(cfg.xCol2)+'&xCol3='+encodeURIComponent(cfg.xCol3)+'&xCol4='+encodeURIComponent(cfg.xCol4)+'&fpsLimit='+cfg.fpsLimit+'&showFormat='+(cfg.showFormat?1:0)+'&heightTheme='+encodeURIComponent(cfg.heightTheme)+'&hiResRange='+(cfg.hiResRange?1:0);saFetch('/plugins/SpectrumAnalyser/save_prefs.json?'+qs).catch(function() {
      }
      );
    };function applyAnalyserParams() {
      var sm=Math.max(0,Math.min(0.95,cfg.smoothing)),mn=Math.max(-110,Math.min(-40,cfg.minDb)),mx=Math.max(mn+10,Math.min(0,cfg.maxDb));var list=[analyser,analyserL,analyserR];for(var i=0;i<list.length;i++) {
        if(list[i]) {
          list[i].smoothingTimeConstant=sm;list[i].minDecibels=mn;list[i].maxDecibels=mx;
        }
      }
    }
    function syncXover() {
      var n=parseInt(cfg.xoverCount,10)||0;document.getElementById('sa-xover-box').style.display=n>0?'block':'none';for(var i=1;i<=3;i++)document.getElementById('sa-xr'+i).style.display=n>=i?'flex':'none';
    }
    function syncDrawer() {
      syncXover();[['hgrad','heightColor'],['htheme','heightTheme'],['hc1','hCol1'],['hc2','hCol2'],['hc3','hCol3'],['xcount','xoverCount'],['x1','xover1'],['x2','xover2'],['x3','xover3'],['xc1','xCol1'],['xc2','xCol2'],['xc3','xCol3'],['xc4','xCol4'],['fps','fpsLimit']].forEach(function(m){document.getElementById('sa-cfg-'+m[0]).value=String(cfg[m[1]]);});document.getElementById('sa-cfg-hires').checked=cfg.hiResRange;document.getElementById('sa-cfg-fmt').checked=cfg.showFormat;document.getElementById('sa-hgrad-cols').style.display=(cfg.heightColor>0&&cfg.heightTheme==='custom')?'flex':'none';document.getElementById('sa-cfg-theme').value=cfg.theme;document.getElementById('sa-cfg-bg').value=cfg.bgMode;document.getElementById('sa-cfg-bars').value=String(cfg.numBars);document.getElementById('sa-cfg-vu').value=cfg.vuMode;document.getElementById('sa-cfg-spectrum').checked=cfg.showSpectrum;document.getElementById('sa-cfg-peaks').checked=cfg.showPeaks;document.getElementById('sa-cfg-speed').value=cfg.peakSpeed;document.getElementById('sa-cfg-stereo').value=cfg.stereoSplit;document.getElementById('sa-cfg-mirror').checked=cfg.mirrorMode;document.getElementById('sa-cfg-scope').checked=cfg.showScope;document.getElementById('sa-cfg-stars').checked=cfg.showStars;document.getElementById('sa-cfg-autohide').checked=cfg.autoHide;document.getElementById('sa-cfg-cover').checked=cfg.showCover;document.getElementById('sa-cfg-grid').checked=cfg.showGrid;document.getElementById('sa-cfg-offset').value=cfg.syncOffset;document.getElementById('sa-cfg-smooth').value=cfg.smoothing;document.getElementById('sa-cfg-tilt').value=cfg.tiltDb;document.getElementById('sa-cfg-mindb').value=cfg.minDb;document.getElementById('sa-cfg-maxdb').value=cfg.maxDb;document.getElementById('sa-cfg-c1').value=cfg.customC1;document.getElementById('sa-cfg-c2').value=cfg.customC2;document.getElementById('sa-cfg-c3').value=cfg.customC3;document.getElementById('sa-cfg-hdart').checked=cfg.hdArt;document.getElementById('sa-custom-cols').style.display=(cfg.theme==='custom'?'flex':'none');
    }
    function resizeCanvas() {
      var r=container.getBoundingClientRect();if(!r.width||!r.height)return;var dpr=window.devicePixelRatio||1;canvasWidth=r.width;canvasHeight=r.height;canvas.width=Math.floor(canvasWidth*dpr);canvas.height=Math.floor(canvasHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    if(window.ResizeObserver)new ResizeObserver(resizeCanvas).observe(container);window.addEventListener('resize',resizeCanvas);setTimeout(resizeCanvas,50);window.saBackToMenu=function() {
      var a=document.getElementById('sa-audio');if(a)a.pause();if(document.fullscreenElement)document.exitFullscreen().catch(function() {
      }
      );if(window.SqueezeJS&&SqueezeJS.UI&&SqueezeJS.UI.loadHome)SqueezeJS.UI.loadHome();else if(window.history.length>1)window.history.back();else window.location.href='/';
    };window.saFullscreen=function() {
      if(!document.fullscreenElement)(wrapper.requestFullscreen?wrapper.requestFullscreen():container.requestFullscreen()).catch(function() {
      }
      );else document.exitFullscreen().catch(function() {
      }
      );
    };window.saStart=function() {
      if(!audioCtx) {
        var AC=window.AudioContext||window.webkitAudioContext;try{audioCtx=new AC({sampleRate:96000});}catch(e){audioCtx=new AC();}analyser=audioCtx.createAnalyser();analyser.fftSize=32768;analyser.minDecibels=-85;analyser.maxDecibels=-12;analyser.smoothingTimeConstant=0.08;var splitter=audioCtx.createChannelSplitter(2);analyserL=audioCtx.createAnalyser();analyserL.fftSize=32768;analyserR=audioCtx.createAnalyser();analyserR.fftSize=32768;applyAnalyserParams();gainNode=audioCtx.createGain();gainNode.gain.value=0;source=audioCtx.createMediaElementSource(audio);var sourceB=audioCtx.createMediaElementSource(audioB);source.connect(analyser);source.connect(splitter);sourceB.connect(analyser);sourceB.connect(splitter);splitter.connect(analyserL,0);splitter.connect(analyserR,1);analyser.connect(gainNode);gainNode.connect(audioCtx.destination);
      }
      if(audioCtx.state==='suspended'){audioCtx.resume();startBtn.textContent='Click Anywhere to Wake Audio';startBtn.style.display='block';}else{startBtn.style.display='none';}isRunning=true;bumpIdle();resizeCanvas();if(!drawing){drawing=true;draw();}pollStatus();
    };setTimeout(function() {
      window.saStart();
    },80);['click','keydown','touchstart'].forEach(function(ev) {
      document.addEventListener(ev,function() {
        if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume();
      }, {
        passive:true
      }
      );
    }
    );function fmtTime(sec,frac) {
      if(!isFinite(sec)||sec<0)sec=0;var m=Math.floor(sec/60),s=Math.floor(sec%60),ms=Math.floor((sec%1)*1000);var msStr=(ms<10?'00':(ms<100?'0':''))+ms;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s+(frac?'.'+msStr:'');
    }
    var lastArtKey='';function fetchHdArt(artist,album,cid) {
      var key=(artist||'')+'|'+(album||'');if(!cfg.hdArt||!artist||key===lastArtKey)return;lastArtKey=key;var q=encodeURIComponent(artist+' '+(album||''));fetch('https://itunes.apple.com/search?media=music&entity=album&limit=1&term='+q).then(function(r) {
        return r.json();
      }
      ).then(function(d) {
        if(currentCoverId===cid&&d.results&&d.results[0]&&d.results[0].artworkUrl100) {
          var hdUrl=d.results[0].artworkUrl100.replace('100x100bb','1200x1200bb');fullCoverImg.src=hdUrl;
        }
      }
      ).catch(function() {
      }
      );
    }
    function updateCover(show,cid,artist,album) {
      if(cid&&currentCoverId!==cid) {
        currentCoverId=cid;fullCoverLoaded=false;lastArtKey='';fullCoverImg.src='/music/'+encodeURIComponent(cid)+'/cover.jpg';coverImg.src='/music/'+encodeURIComponent(cid)+'/cover_150x150_o.jpg';fetchHdArt(artist,album,cid);
      }
      else if(!cid) {
        currentCoverId=null;fullCoverLoaded=false;lastArtKey='';
      }
      if(show&&cid) {
        coverImg.style.display='block';trackInfo.classList.remove('centered');
      }
      else {
        coverImg.style.display='none';trackInfo.classList.add('centered');
      }
    }
    var drawing=false,pollTimer=null;function pollStatus() {
      clearTimeout(pollTimer);if(!isRunning||!document.getElementById('sa-visualizer'))return;var q=playerId?'?player='+encodeURIComponent(playerId):'';saFetch('/plugins/SpectrumAnalyser/status.json'+q).then(function(r) {
        return r.json();
      }
      ).then(function(data) {
        if(data.player)playerId=data.player;if(data.config&&data.config.userDefault)userDefaultCfg=data.config.userDefault;if(data.config&&data.config.userPresets) {
          userPresets=data.config.userPresets;renderUserPresets();
        }
        if(data.config&&(Date.now()-lastSaveTime>2500)) {
          cfg.theme=data.config.theme||'cyan_purple';cfg.bgMode=data.config.bgMode||'charcoal';cfg.numBars=parseInt(data.config.numBars,10)||64;cfg.vuMode=data.config.vuMode||'off';cfg.showSpectrum=(data.config.showSpectrum===undefined)?true:!!data.config.showSpectrum;cfg.showPeaks=!!data.config.showPeaks;cfg.peakSpeed=data.config.peakSpeed||'medium';cfg.stereoSplit=data.config.stereoSplit||'off';cfg.mirrorMode=!!data.config.mirrorMode;cfg.showScope=!!data.config.showScope;cfg.showStars=!!data.config.showStars;cfg.autoHide=!!data.config.autoHide;cfg.showCover=!!data.config.showCover;cfg.showGrid=!!data.config.showGrid;cfg.syncOffset=parseFloat(data.config.syncOffset);if(isNaN(cfg.syncOffset))cfg.syncOffset=0.30;if(data.config.smoothing!==undefined)cfg.smoothing=parseFloat(data.config.smoothing);if(data.config.tiltDb!==undefined)cfg.tiltDb=parseFloat(data.config.tiltDb);if(data.config.minDb!==undefined)cfg.minDb=parseFloat(data.config.minDb);if(data.config.maxDb!==undefined)cfg.maxDb=parseFloat(data.config.maxDb);if(data.config.customC1)cfg.customC1=data.config.customC1;if(data.config.customC2)cfg.customC2=data.config.customC2;if(data.config.customC3)cfg.customC3=data.config.customC3;if(data.config.hdArt!==undefined)cfg.hdArt=!!data.config.hdArt;if(data.config.showFormat!==undefined)cfg.showFormat=!!data.config.showFormat;if(data.config.heightTheme)cfg.heightTheme=data.config.heightTheme;if(data.config.hiResRange!==undefined)cfg.hiResRange=!!data.config.hiResRange;if(data.config.fpsLimit!==undefined)cfg.fpsLimit=parseInt(data.config.fpsLimit,10)||0;if(data.config.heightColor!==undefined)cfg.heightColor=parseInt(data.config.heightColor,10)||0;if(data.config.hCol1)cfg.hCol1=data.config.hCol1;if(data.config.hCol2)cfg.hCol2=data.config.hCol2;if(data.config.hCol3)cfg.hCol3=data.config.hCol3;if(data.config.xoverCount!==undefined)cfg.xoverCount=parseInt(data.config.xoverCount,10)||0;if(data.config.xover1)cfg.xover1=parseInt(data.config.xover1,10);if(data.config.xover2)cfg.xover2=parseInt(data.config.xover2,10);if(data.config.xover3)cfg.xover3=parseInt(data.config.xover3,10);if(data.config.xCol1)cfg.xCol1=data.config.xCol1;if(data.config.xCol2)cfg.xCol2=data.config.xCol2;if(data.config.xCol3)cfg.xCol3=data.config.xCol3;if(data.config.xCol4)cfg.xCol4=data.config.xCol4;applyAnalyserParams();
        }
        if(!document.getElementById('sa-drawer').classList.contains('open'))syncDrawer();isPlayingState=!!data.playing;var pb=document.getElementById('sa-play-btn');if(pb)pb.innerHTML=isPlayingState?'<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>':'<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';if(data.playing) {
          trackDuration=parseFloat(data.duration)||0;streamUnsupported=(data.streamable===0||data.streamable===false);isLiveStream=!!data.isLive;fallbackPos=parseFloat(data.position)||0;fallbackPollAt=performance.now();document.getElementById('sa-title').textContent=data.title;var fe=document.getElementById('sa-fmt');if(fe){if(cfg.showFormat&&data.format){fe.textContent=data.format;fe.style.display='inline-block';}else{fe.style.display='none';}}document.getElementById('sa-artist').textContent=data.artist;updateCover(cfg.showCover,data.coverid,data.artist,data.album);if(streamUnsupported){if(currentTrackId!==data.id){currentTrackId=data.id;preloadedId=null;justSwappedId=null;audio.pause();audioB.pause();}}else if(justSwappedId&&data.id!==justSwappedId&&(Date.now()-justSwappedAt)<2500){}else if(data.id!==currentTrackId){justSwappedId=null;currentTrackId=data.id;var tgt=Math.max(0,data.position+cfg.syncOffset);if(preloadedId===data.id){audio.pause();var tmp=audio;audio=audioB;audioB=tmp;preloadedId=null;bindEnded(audio);if(tgt>0.2)audio.currentTime=tgt;audio.play().catch(function(){});}else{preloadedId=null;audio.src='/plugins/SpectrumAnalyser/stream?'+(playerId?'player='+encodeURIComponent(playerId)+'&':'')+'track_id='+encodeURIComponent(data.id)+'&t='+Date.now();audio.currentTime=tgt;audio.play().catch(function(){});}}else{if(justSwappedId&&data.position>=0.4)justSwappedId=null;if(audio.paused&&(!popupWin||popupWin.closed))audio.play().catch(function(){});if(!justSwappedId&&!isLiveStream&&Math.abs(audio.currentTime-(data.position+cfg.syncOffset))>0.25)audio.currentTime=Math.max(0,data.position+cfg.syncOffset);if(data.nextId&&preloadedId!==data.nextId&&trackDuration>0&&(trackDuration-data.position)<12){preloadedId=data.nextId;audioB.src='/plugins/SpectrumAnalyser/stream?'+(playerId?'player='+encodeURIComponent(playerId)+'&':'')+'track_id='+encodeURIComponent(data.nextId)+'&t='+Date.now();audioB.load();}}}else{currentTrackId=null;preloadedId=null;streamUnsupported=false;if(!audio.paused)audio.pause();if(!audioB.paused)audioB.pause();document.getElementById('sa-title').textContent='Stopped';var fe0=document.getElementById('sa-fmt');if(fe0)fe0.style.display='none';document.getElementById('sa-artist').textContent='Play a track in Lyrion to begin';updateCover(false,null,'','');if(timeEl)timeEl.textContent='00:00.000 / 00:00';if(seekFill)seekFill.style.width='0%';}}).catch(function(){}).finally(function(){if(isRunning&&document.getElementById('sa-visualizer')){clearTimeout(pollTimer);pollTimer=setTimeout(pollStatus,1000);}});}
function hexRgb(h){h=(h||'#00dfd8').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];var n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255];}
function mixRgb(a,b,t){return 'rgb('+Math.round(a[0]+(b[0]-a[0])*t)+','+Math.round(a[1]+(b[1]-a[1])*t)+','+Math.round(a[2]+(b[2]-a[2])*t)+')';}
function getHeightColor(v){v=Math.max(0,Math.min(1,v||0));var th=cfg.heightTheme||'rainbow';if(th==='custom'){var c1=hexRgb(cfg.hCol1||'#1db954'),c2=hexRgb(cfg.hCol2||'#f59e0b'),c3=hexRgb(cfg.hCol3||'#ef4444');return v<0.55?mixRgb(c1,c2,v/0.55):mixRgb(c2,c3,(v-0.55)/0.45);}var maps={rainbow:[[110,40,240],[0,130,255],[0,225,210],[30,215,95],[245,215,20],[255,120,0],[245,30,55]],vu:[[20,185,80],[130,225,40],[245,195,15],[255,110,10],[240,30,45]],plasma:[[45,15,135],[155,30,175],[235,75,110],[255,165,45],[255,235,120]],icefire:[[20,75,205],[0,210,245],[225,245,255],[255,165,30],[235,35,45]]};var st=maps[th]||maps.rainbow,p=v*(st.length-1),idx=Math.min(st.length-2,Math.floor(p));return mixRgb(st[idx],st[idx+1],p-idx);}
function getColor(th,x,v){x=Math.max(0,Math.min(1,x||0));v=Math.max(0,Math.min(1,v||0));var P=window.saPal;if(P)return x<0.5?mixRgb(P[0],P[1],x*2):mixRgb(P[1],P[2],(x-0.5)*2);if(th==='custom'){var c1=hexRgb(cfg.customC1),c2=hexRgb(cfg.customC2),c3=hexRgb(cfg.customC3);return x<0.5?mixRgb(c1,c2,x*2):mixRgb(c2,c3,(x-0.5)*2);}if(th==='dsotm'){var stops=[[255,0,60],[255,130,0],[255,220,0],[0,210,90],[0,170,255],[150,60,255]],p=x*(stops.length-1),i=Math.min(stops.length-2,Math.floor(p));return mixRgb(stops[i],stops[i+1],p-i);}if(th==='classic_vu'){return v<0.65?mixRgb([20,185,80],[120,220,40],v/0.65):(v<0.85?mixRgb([220,200,20],[255,140,0],(v-0.65)/0.2):mixRgb([255,90,20],[255,25,50],(v-0.85)/0.15));}if(th==='fire')return mixRgb([180,20,10],[255,215,40],x*0.65+v*0.35);if(th==='matrix')return mixRgb([10,120,45],[90,255,140],0.25+v*0.75);if(th==='ice')return mixRgb([20,90,220],[150,245,255],x*0.5+v*0.5);return mixRgb([0,223,216],[140,55,235],x*0.75+v*0.25);}
function drawGrid(pL,pR,pT,uW,uH,lMin,lMax){ctx.save();ctx.font='11px sans-serif';var mn=analyser?analyser.minDecibels:-85,mx=analyser?analyser.maxDecibels:-12,sp=mx-mn,dbs=[-15];for(var t=Math.ceil(mn/10)*10;t<=mx;t+=10)dbs.push(t);ctx.textAlign='right';ctx.textBaseline='middle';for(var d=0;d<dbs.length;d++){if(dbs[d]<mn+3||dbs[d]>mx-2)continue;var r=(dbs[d]-mn)/sp,y=pT+uH-r*uH;ctx.strokeStyle='rgba(255,255,255,0.08)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pL,y);ctx.lineTo(pL+uW,y);ctx.stroke();ctx.fillStyle='rgba(255,255,255,0.45)';ctx.fillText(dbs[d]+'dB',pL-6,y);}var fs=[{f:20,l:'20Hz'},{f:30,l:'30Hz'},{f:60,l:'60Hz'},{f:125,l:'125Hz'},{f:250,l:'250Hz'},{f:500,l:'500Hz'},{f:1000,l:'1kHz'},{f:2000,l:'2kHz'},{f:4000,l:'4kHz'},{f:8000,l:'8kHz'},{f:16000,l:'16kHz'},{f:20000,l:'20kHz'},{f:32000,l:'32kHz'},{f:48000,l:'48kHz'}];ctx.textAlign='center';ctx.textBaseline='top';var bY=pT+uH;var lastX=-99;for(var m=0;m<fs.length;m++){var fr=(Math.log10(fs[m].f)-lMin)/(lMax-lMin);if(fr<0||fr>1)continue;var x=pL+fr*uW;if(x-lastX<40)continue;lastX=x;ctx.strokeStyle='rgba(255,255,255,0.06)';ctx.beginPath();ctx.moveTo(x,pT);ctx.lineTo(x,bY);ctx.stroke();ctx.fillStyle='rgba(255,255,255,0.5)';ctx.fillText(fs[m].l,x,bY+6);}ctx.restore();}
var saBgCache=null,saBgKey='';function drawBackground(bg){var outCol='#121212',inCol='#1e1e1e';if(bg==='oled'){outCol='#000';inCol='#000';}else if(bg==='midnight'){outCol='#060b19';inCol='#0b132b';}else if(bg==='emerald'){outCol='#03100b';inCol='#061a12';}else if(bg==='amber'){outCol='#110a04';inCol='#1c1108';}else if(bg==='violet'){outCol='#0c0516';inCol='#140824';}wrapper.style.background=outCol;ctx.fillStyle=inCol;ctx.fillRect(0,0,canvasWidth,canvasHeight);if(bg==='art_ambient'&&fullCoverLoaded){var rg=ctx.createRadialGradient(canvasWidth*0.5,canvasHeight*0.5,20,canvasWidth*0.5,canvasHeight*0.5,Math.max(canvasWidth,canvasHeight)*0.7);rg.addColorStop(0,'rgba('+ambR+','+ambG+','+ambB+',0.45)');rg.addColorStop(1,'rgba(10,10,12,0.95)');ctx.fillStyle=rg;ctx.fillRect(0,0,canvasWidth,canvasHeight);}else if((bg==='art_blur'||bg==='art_tiled'||bg==='art_crisp')&&fullCoverLoaded&&fullCoverImg.naturalWidth>0){var key=bg+'|'+canvasWidth+'x'+canvasHeight+'|'+fullCoverImg.src;if(!saBgCache||saBgKey!==key){saBgKey=key;if(!saBgCache)saBgCache=document.createElement('canvas');saBgCache.width=canvasWidth;saBgCache.height=canvasHeight;var bctx=saBgCache.getContext('2d');bctx.fillStyle=inCol;bctx.fillRect(0,0,canvasWidth,canvasHeight);bctx.save();bctx.filter=(bg==='art_crisp')?'brightness(0.24)':'blur(24px) brightness(0.28)';var biw=fullCoverImg.naturalWidth,bih=fullCoverImg.naturalHeight;if(bg==='art_tiled'){var bts=220/Math.max(biw,bih),btc=document.createElement('canvas');btc.width=Math.round(biw*bts);btc.height=Math.round(bih*bts);btc.getContext('2d').drawImage(fullCoverImg,0,0,btc.width,btc.height);bctx.fillStyle=bctx.createPattern(btc,'repeat');bctx.fillRect(-30,-30,canvasWidth+60,canvasHeight+60);}else{var bsc=Math.max((canvasWidth+60)/biw,(canvasHeight+60)/bih),bdw=biw*bsc,bdh=bih*bsc;bctx.drawImage(fullCoverImg,(canvasWidth-bdw)/2,(canvasHeight-bdh)/2,bdw,bdh);}bctx.restore();}ctx.drawImage(saBgCache,0,0);}}
function drawStars(bass){ctx.save();for(var i=0;i<stars.length;i++){var s=stars[i];s.x-=(0.0006+bass*0.004)*s.z;if(s.x<0){s.x=1;s.y=Math.random();}ctx.fillStyle='rgba(255,255,255,'+(0.25+s.z*0.5+bass*0.25)+')';ctx.beginPath();ctx.arc(s.x*canvasWidth,s.y*canvasHeight,s.z*(1.4+bass*1.8),0,Math.PI*2);ctx.fill();}ctx.restore();}
function getRms(an){if(!an)return 0;var buf=new Float32Array(an.fftSize);an.getFloatTimeDomainData(buf);var sum=0;for(var i=0;i<buf.length;i++)sum+=buf[i]*buf[i];var rms=Math.sqrt(sum/buf.length);return Math.max(0,Math.min(1,(20*Math.log10(rms+1e-5)+42)/42));}
function drawVfdSeg(x,y,w,h,lit,over,peak){if(lit||peak){ctx.fillStyle=over?'#ff2a55':'#00f0ff';ctx.shadowColor=over?'rgba(255,42,85,0.85)':'rgba(0,240,255,0.85)';ctx.shadowBlur=peak?10:7;}else{ctx.fillStyle=over?'rgba(255,42,85,0.10)':'rgba(0,240,255,0.08)';ctx.shadowBlur=0;}ctx.fillRect(x,y,w,h);}
function drawVU(mode,solo){var l=getRms(analyserL),r=getRms(analyserR);vuSmoothL=l>vuSmoothL?vuSmoothL*0.4+l*0.6:vuSmoothL*0.84+l*0.16;vuSmoothR=r>vuSmoothR?vuSmoothR*0.4+r*0.6:vuSmoothR*0.84+r*0.16;vuPeakL=Math.max(vuSmoothL,vuPeakL-0.004*frameK);vuPeakR=Math.max(vuSmoothR,vuPeakR-0.004*frameK);ctx.save();if(mode==='analog'){var pw=solo?Math.min(860,canvasWidth*0.84):Math.min(540,canvasWidth*0.58),ph=solo?148:104,px=(canvasWidth-pw)*0.5,py=solo?(canvasHeight-ph)*0.5:18;ctx.fillStyle='rgba(6,10,14,0.92)';ctx.strokeStyle='rgba(0,240,255,0.22)';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(px,py,pw,ph,8);ctx.fill();ctx.stroke();var segs=36,padX=34,padR=16,barW=pw-padX-padR,gap=2,sw=(barW-(segs-1)*gap)/segs,sh=solo?24:15,yL=py+(solo?24:15),yR=py+ph-(solo?24:15)-sh;ctx.font='bold '+(solo?13:11)+'px monospace';ctx.fillStyle='#00f0ff';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('L',px+12,yL+sh*0.5);ctx.fillText('R',px+12,yR+sh*0.5);var pkIdxL=Math.floor(vuPeakL*segs),pkIdxR=Math.floor(vuPeakR*segs);for(var i=0;i<segs;i++){var sx=px+padX+i*(sw+gap),thr=(i+0.5)/segs,over=(i>=28);drawVfdSeg(sx,yL,sw,sh,vuSmoothL>=thr,over,i===pkIdxL&&vuPeakL>0.02);drawVfdSeg(sx,yR,sw,sh,vuSmoothR>=thr,over,i===pkIdxR&&vuPeakR>0.02);}ctx.shadowBlur=0;ctx.font='600 '+(solo?11:9)+'px monospace';ctx.textAlign='center';var marks=[{p:0,t:'-40'},{p:0.25,t:'-20'},{p:0.5,t:'-10'},{p:0.65,t:'-6'},{p:0.77,t:'0dB'},{p:0.9,t:'+3'},{p:1,t:'+6'}];for(var m=0;m<marks.length;m++){var mx=px+padX+marks[m].p*barW;ctx.fillStyle=marks[m].p>=0.77?'rgba(255,80,110,0.85)':'rgba(180,235,245,0.7)';ctx.fillText(marks[m].t,mx,py+ph*0.5);}}else{var segs=40,bw=12,y0=18,h=canvasHeight-36,gap=2,sh=(h-(segs-1)*gap)/segs,cols=[{x:9,v:vuSmoothL,p:vuPeakL},{x:canvasWidth-21,v:vuSmoothR,p:vuPeakR}];for(var c=0;c<cols.length;c++){var col=cols[c],pkIdx=Math.floor(col.p*segs);ctx.shadowBlur=0;ctx.fillStyle='rgba(6,10,14,0.85)';ctx.fillRect(col.x-3,y0-3,bw+6,h+6);for(var j=0;j<segs;j++){var sy=y0+h-(j+1)*sh-j*gap,thr=(j+0.5)/segs,over=(j>=31);drawVfdSeg(col.x,sy,bw,sh,col.v>=thr,over,j===pkIdx&&col.p>0.02);}}}ctx.restore();}
function renderBand(dA,wData,pkArr,tmArr,pL,pT,uW,uH,mode,lbl){var nB=cfg.numBars,isCont=(nB===8192),showSpec=!!cfg.showSpectrum,hF=cfg.peakSpeed==='slow'?40:(cfg.peakSpeed==='fast'?12:25),grav=cfg.peakSpeed==='slow'?0.003:(cfg.peakSpeed==='fast'?0.012:0.006),tB=dA.length,nyq=(audioCtx?audioCtx.sampleRate:44100)/2,lMin=Math.log10(20),lMax=Math.log10(cfg.hiResRange?Math.min(48000,nyq):Math.min(22050,nyq)),isMir=(mode==='mirror'||mode==='wingL'||mode==='wingR'),midY=pT+uH*0.5;if(cfg.showGrid&&showSpec&&!isMir&&mode!=='wingTop'&&mode!=='wingBot')drawGrid(pL,16,pT,uW,uH,lMin,lMax);if(showSpec){var sW=uW/nB,bW=Math.max(1,sW*0.76),cH=Math.max(2,Math.min(4,uH*0.012)),vGrad=null,isArt=(cfg.theme==='album_art'||cfg.theme==='album_art_tiled'||cfg.theme==='album_art_cut'),useArt=(isArt&&fullCoverLoaded&&fullCoverImg.naturalWidth>0),tCtx=ctx;if(useArt){if(!window.saMaskCanvas)window.saMaskCanvas=document.createElement('canvas');var mc=window.saMaskCanvas;if(mc.width!==canvas.width||mc.height!==canvas.height){mc.width=canvas.width;mc.height=canvas.height;}tCtx=mc.getContext('2d');var dpr=window.devicePixelRatio||1;tCtx.globalCompositeOperation='source-over';tCtx.setTransform(dpr,0,0,dpr,0,0);tCtx.clearRect(pL,pT,uW,uH);}var pts=[];if(isCont)nB=2048;sW=uW/nB;bW=Math.max(1,sW*0.76);for(var i=0;i<nB;i++){var fS=Math.pow(10,lMin+(i/nB)*(lMax-lMin)),fE=Math.pow(10,lMin+((i+1)/nB)*(lMax-lMin)),fC=Math.sqrt(fS*fE),eS=(fS/nyq)*tB,eE=(fE/nyq)*tB,bS=Math.max(4,Math.floor(eS)),bE=Math.max(bS,Math.min(tB-1,Math.ceil(eE))),pk=0,mid=Math.max(4,(eS+eE)*0.5),i0=Math.floor(mid),i1=Math.min(tB-1,i0+1),f=mid-i0,interp=dA[i0]+(dA[i1]-dA[i0])*f;if(bE<=bS+1)pk=interp;else{var sum=0,cnt=0;for(var b=bS;b<=bE;b++){sum+=dA[b];cnt++;}var avg=sum/cnt,blend=Math.min(1,(eE-eS-1)/3);pk=interp*(1-blend)+avg*blend;}var nV=0,mnD=cfg.minDb||-85,spD=(cfg.maxDb||-12)-mnD;if(pk>1&&spD>0){var wDb=(mnD+(pk/255)*spD)+(Math.log2(fC/500)*(cfg.tiltDb||0));nV=Math.max(0,Math.min(1,(wDb-mnD)/spD));}if(nV>=pkArr[i]){pkArr[i]=nV;tmArr[i]=hF;}else if(cfg.peakSpeed!=='hold'){if(tmArr[i]>0)tmArr[i]-=frameK;else pkArr[i]=Math.max(0,pkArr[i]-grav*frameK);}var idx=(mode==='wingL')?(nB-1-i):i,bH=isMir?(nV*uH*0.5):(nV*uH),x=pL+idx*sW+(sW-bW)/2,y=isMir?(midY-bH):(mode==='wingBot'?pT:(pT+uH-bH));if(isCont)pts.push(bH);else{if(useArt)tCtx.fillStyle='#ffffff';else if(parseInt(cfg.heightColor,10)===2){tCtx.fillStyle=getHeightColor(nV);}else if(parseInt(cfg.heightColor,10)===1){if(!vGrad){vGrad=tCtx.createLinearGradient(0,isMir?midY:(mode==='wingBot'?pT:pT+uH),0,mode==='wingBot'?pT+uH:pT);for(var hs=0;hs<=8;hs++)vGrad.addColorStop(hs/8,getHeightColor(hs/8));}tCtx.fillStyle=vGrad;}else if((cfg.xoverCount||0)>0){var xc=parseInt(cfg.xoverCount,10),bc=cfg.xCol1||'#00dfd8';if(xc>=1&&fC>=(cfg.xover1||80))bc=cfg.xCol2||'#1db954';if(xc>=2&&fC>=(cfg.xover2||2500))bc=cfg.xCol3||'#7928ca';if(xc>=3&&fC>=(cfg.xover3||8000))bc=cfg.xCol4||'#ff007f';tCtx.fillStyle=bc;}else tCtx.fillStyle=getColor(cfg.theme,i/(nB-1),nV);tCtx.fillRect(x,y,bW,isMir?(bH*2):bH);}}if(isCont){var sm=[];for(var q=0;q<pts.length;q++){var h0=pts[Math.max(0,q-2)],h1=pts[Math.max(0,q-1)],h2=pts[q],h3=pts[Math.min(pts.length-1,q+1)],h4=pts[Math.min(pts.length-1,q+2)];sm.push((h0+2*h1+3*h2+2*h3+h4)/9);}if(mode==='wingL')sm.reverse();tCtx.beginPath();tCtx.lineJoin='round';if(isMir){tCtx.moveTo(pL,midY);for(var a=0;a<sm.length;a++)tCtx.lineTo(pL+(a/(nB-1))*uW,midY-sm[a]);for(var b2=sm.length-1;b2>=0;b2--)tCtx.lineTo(pL+(b2/(nB-1))*uW,midY+sm[b2]);tCtx.closePath();}else if(mode==='wingBot'){tCtx.moveTo(pL,pT);for(var a=0;a<sm.length;a++)tCtx.lineTo(pL+(a/(nB-1))*uW,pT+sm[a]);tCtx.lineTo(pL+uW,pT);tCtx.closePath();}else{tCtx.moveTo(pL,pT+uH);for(var a=0;a<sm.length;a++)tCtx.lineTo(pL+(a/(nB-1))*uW,pT+uH-sm[a]);tCtx.lineTo(pL+uW,pT+uH);tCtx.closePath();}if(useArt)tCtx.fillStyle='#ffffff';else{var g=tCtx.createLinearGradient(mode==='wingL'?pL+uW:pL,0,mode==='wingL'?pL:pL+uW,0);for(var k=0;k<=10;k++)g.addColorStop(k/10,getColor(cfg.theme,k/10,0.65));tCtx.fillStyle=g;}tCtx.fill();}if(useArt&&cfg.theme==='album_art_cut'){
var cc=window.saCutCanvas||(window.saCutCanvas=document.createElement('canvas'));if(cc.width!==canvas.width||cc.height!==canvas.height){cc.width=canvas.width;cc.height=canvas.height;}
var cx=cc.getContext('2d'),r=window.devicePixelRatio||1,cw=fullCoverImg.naturalWidth,ch=fullCoverImg.naturalHeight,k0=Math.min(canvasWidth/cw,canvasHeight/ch),w0=cw*k0,h0=ch*k0,ox=(canvasWidth-w0)/2,oy=(canvasHeight-h0)/2;
cx.setTransform(r,0,0,r,0,0);cx.globalCompositeOperation='source-over';cx.clearRect(0,0,canvasWidth,canvasHeight);
cx.save();cx.beginPath();cx.rect(pL,pT,uW,uH);cx.clip();cx.drawImage(fullCoverImg,ox,oy,w0,h0);cx.globalCompositeOperation='destination-out';cx.setTransform(1,0,0,1,0,0);cx.drawImage(window.saMaskCanvas,0,0);cx.restore();
ctx.save();ctx.beginPath();ctx.rect(pL,pT,uW,uH);ctx.clip();ctx.beginPath();ctx.rect(0,0,canvasWidth,canvasHeight);ctx.rect(ox,oy,w0,h0);ctx.clip('evenodd');ctx.globalAlpha=0.35;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(window.saMaskCanvas,0,0);ctx.restore();
ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cc,0,0);ctx.restore();
}else if(useArt){tCtx.globalCompositeOperation='source-in';var iw=fullCoverImg.naturalWidth,ih=fullCoverImg.naturalHeight;if(cfg.theme==='album_art_tiled'){var ts=180/Math.max(iw,ih);if(!window.saTileCanvas)window.saTileCanvas=document.createElement('canvas');var tc=window.saTileCanvas;tc.width=Math.round(iw*ts);tc.height=Math.round(ih*ts);tc.getContext('2d').drawImage(fullCoverImg,0,0,tc.width,tc.height);tCtx.fillStyle=tCtx.createPattern(tc,'repeat');tCtx.fillRect(pL,pT,uW,uH);}else{var sc=Math.max(uW/iw,uH/ih),dw=iw*sc,dh=ih*sc;tCtx.drawImage(fullCoverImg,pL+(uW-dw)/2,pT+(uH-dh)/2,dw,dh);}ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(window.saMaskCanvas,0,0);ctx.restore();}if(cfg.showPeaks&&!isCont){for(var j=0;j<nB;j++){if(pkArr[j]>0.01){var jIdx=(mode==='wingL')?(nB-1-j):j,px=pL+jIdx*sW+(sW-bW)/2;ctx.fillStyle='#ffffff';if(isMir){var off=pkArr[j]*uH*0.5;ctx.fillRect(px,Math.max(pT,midY-off-cH),bW,cH);ctx.fillRect(px,Math.min(pT+uH-cH,midY+off),bW,cH);}else if(mode==='wingBot')ctx.fillRect(px,Math.min(pT+uH-cH,pT+pkArr[j]*uH),bW,cH);else ctx.fillRect(px,Math.max(pT,pT+uH-(pkArr[j]*uH)-cH),bW,cH);}}}}if(cfg.showScope&&wData){ctx.save();ctx.beginPath();if(!showSpec){var sg=ctx.createLinearGradient(pL,0,pL+uW,0);for(var sk=0;sk<=10;sk++)sg.addColorStop(sk/10,getColor(cfg.theme,sk/10,0.75));ctx.strokeStyle=sg;ctx.lineWidth=2.5;}else{ctx.strokeStyle='rgba(255,255,255,0.7)';ctx.lineWidth=1.75;}for(var w=0;w<wData.length;w++){var wx=pL+(w/(wData.length-1))*uW,wy=midY+wData[w]*(uH*0.42);if(w===0)ctx.moveTo(wx,wy);else ctx.lineTo(wx,wy);}ctx.stroke();ctx.restore();}var xCnt=parseInt(cfg.xoverCount,10)||0;if(xCnt>0&&showSpec){var xFs=[cfg.xover1||80,cfg.xover2||2500,cfg.xover3||8000].slice(0,xCnt);ctx.save();ctx.setLineDash([4,4]);ctx.lineWidth=1.2;ctx.font='600 10px monospace';for(var xi=0;xi<xFs.length;xi++){var xf=xFs[xi],xfr=(Math.log10(xf)-lMin)/(lMax-lMin);if(xfr<=0||xfr>=1)continue;var xx=(mode==='wingL')?(pL+uW-xfr*uW):(pL+xfr*uW);ctx.strokeStyle='rgba(255,255,255,0.35)';ctx.beginPath();ctx.moveTo(xx,pT);ctx.lineTo(xx,pT+uH);ctx.stroke();ctx.fillStyle='rgba(255,255,255,0.65)';ctx.textAlign='left';ctx.fillText((xf>=1000?(xf/1000).toFixed(1).replace(/\.0$/,'')+'k':xf)+'Hz',xx+4,pT+12);}ctx.restore();}if(lbl){ctx.save();ctx.font='bold 15px monospace';ctx.fillStyle='rgba(255,255,255,0.68)';ctx.textAlign='left';var ly=(mode==='wingBot')?(pT+uH-8):(pT+18);ctx.fillText(lbl,pL+8,ly);ctx.restore();}window.saBands.push({pL:pL,pT:pT,uW:uW,uH:uH,lMin:lMin,lMax:lMax,mode:mode,pk:pkArr,lbl:lbl});}
var lastDrawTime=0,frameK=1,peakTrack=null;function draw(now){if(!document.getElementById('sa-visualizer'))return;requestAnimationFrame(draw);if(cfg.fpsLimit>0&&now&&(now-lastDrawTime)<(1000/cfg.fpsLimit-1))return;var tNow=now||performance.now();frameK=lastDrawTime?Math.max(0,Math.min(6,(tNow-lastDrawTime)/16.667)):1;lastDrawTime=tNow;if(!analyser)return;if(timeEl&&isPlayingState){var cur=streamUnsupported?(fallbackPos+(performance.now()-fallbackPollAt)/1000):Math.max(0,(audio.currentTime||0)-cfg.syncOffset);timeEl.textContent=isLiveStream?(fmtTime(cur,false)+' / LIVE'):(fmtTime(cur,true)+' / '+fmtTime(trackDuration,false));if(seekFill&&trackDuration>0)seekFill.style.width=Math.min(100,(cur/trackDuration)*100)+'%';}var nB=cfg.numBars,mir=!!cfg.mirrorMode,sp=cfg.stereoSplit||'off',showSpec=!!cfg.showSpectrum;if(peaks.length!==nB){peaks=new Array(nB).fill(0);peakHoldTimers=new Array(nB).fill(0);peaksR=new Array(nB).fill(0);peakHoldTimersR=new Array(nB).fill(0);}if(currentTrackId!==null&&currentTrackId!==peakTrack){peakTrack=currentTrackId;peaks.fill(0);peaksR.fill(0);peakHoldTimers.fill(0);peakHoldTimersR.fill(0);}var tB=analyser.frequencyBinCount,dA=new Uint8Array(tB);analyser.getByteFrequencyData(dA);var bassSum=0;for(var bs=16;bs<=42;bs++)bassSum+=dA[bs];var bassEnergy=Math.min(1,(bassSum/27)/210);ctx.globalCompositeOperation='source-over';window.saBands=[];drawBackground(cfg.bgMode||'charcoal');if(cfg.showStars)drawStars(bassEnergy);var vuPad=(cfg.vuMode==='bars')?24:0,needAx=(cfg.showGrid&&showSpec&&!mir),pL=(needAx?44:14)+vuPad,pR=16+vuPad,pT=14,pB=(needAx?26:14),uW=canvasWidth-pL-pR,uH=canvasHeight-pT-pB-(window.saReserve||0)-(window.saMirrorRoom||0),wM=cfg.showScope?new Float32Array(2048):null;if(wM)analyser.getFloatTimeDomainData(wM);if(sp==='off'||!analyserL||!analyserR)renderBand(dA,wM,peaks,peakHoldTimers,pL,pT,uW,uH,mir?'mirror':'normal','');else{var dL=new Uint8Array(tB),dR=new Uint8Array(tB);analyserL.getByteFrequencyData(dL);analyserR.getByteFrequencyData(dR);var wL=cfg.showScope?new Float32Array(2048):null,wR=cfg.showScope?new Float32Array(2048):null;if(wL){analyserL.getFloatTimeDomainData(wL);analyserR.getFloatTimeDomainData(wR);}if(sp==='side'){var gap=mir?2:(needAx?48:16),halfW=(uW-gap)*0.5;renderBand(dL,wL,peaks,peakHoldTimers,pL,pT,halfW,uH,mir?'wingL':'normal','L');renderBand(dR,wR,peaksR,peakHoldTimersR,pL+halfW+gap,pT,halfW,uH,mir?'wingR':'normal','R');}else{var gapY=(mir?2:(needAx?28:16))+(window.saMirrorRoom||0),halfH=(uH-gapY)*0.5;renderBand(dL,wL,peaks,peakHoldTimers,pL,pT,uW,halfH,mir?'wingTop':'normal','L');renderBand(dR,wR,peaksR,peakHoldTimersR,pL,pT+halfH+gapY,uW,halfH,mir?'wingBot':'normal','R');}}if(streamUnsupported){var msg='Spectrum analysis unavailable for proprietary streaming services (local files & HTTP radio supported)';ctx.save();ctx.font='600 13px sans-serif';var tw=ctx.measureText(msg).width,bw=Math.min(canvasWidth-32,tw+36),bh=42,bx=(canvasWidth-bw)*0.5,by=(canvasHeight-bh)*0.5;ctx.fillStyle='rgba(10,14,22,0.92)';ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(bx,by,bw,bh,10);ctx.fill();ctx.stroke();ctx.fillStyle='#f1f5f9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(msg,canvasWidth*0.5,canvasHeight*0.5,bw-20);ctx.restore();}if(cfg.vuMode&&cfg.vuMode!=='off')drawVU(cfg.vuMode,!showSpec&&!cfg.showScope);if(analyserL){var st={art:fullCoverLoaded&&fullCoverImg.naturalWidth>0?fullCoverImg:null,ctx:ctx,w:canvasWidth,h:canvasHeight,bands:window.saBands,cfg:cfg,ac:audioCtx,mono:analyser,L:analyserL,R:analyserR,track:currentTrackId,dur:isLiveStream?0:trackDuration,pos:Math.max(0,(audio.currentTime||0)-cfg.syncOffset),playing:isPlayingState&&!streamUnsupported};if(window.saCandy)window.saCandy(st);if(window.saExtras)window.saExtras(st);}}
};})();
