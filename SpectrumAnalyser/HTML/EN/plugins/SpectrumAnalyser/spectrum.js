(function() {
  window.saBoot=function() {
    var wrapper=document.getElementById('sa-wrapper');if(!wrapper||wrapper.dataset.booted==='1')return;wrapper.dataset.booted='1';function getCookie(n) {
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
        fetch('/plugins/SpectrumAnalyser/status.json').then(function(r) {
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
    };var audioCtx,analyser,analyserL,analyserR,source,gainNode,currentTrackId=null,currentCoverId=null,isRunning=false,isPlayingState=false,trackDuration=0,canvasWidth=800,canvasHeight=300;var cfg= {
      theme:'cyan_purple',bgMode:'charcoal',numBars:64,showPeaks:true,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'off',showSpectrum:true,autoHide:false,showCover:true,showGrid:true,syncOffset:0.30,smoothing:0.08,tiltDb:0,minDb:-85,maxDb:-12,customC1:'#ff007f',customC2:'#7928ca',customC3:'#00dfd8',hdArt:true,stereoSplit:'off',showFormat:true,fpsLimit:0,heightColor:false,hCol1:'#1db954',hCol2:'#f59e0b',hCol3:'#ef4444',xoverCount:0,xover1:80,xover2:2500,xover3:8000,xCol1:'#00dfd8',xCol2:'#1db954',xCol3:'#7928ca',xCol4:'#ff007f'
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
      fetch('/plugins/SpectrumAnalyser/save_presets.json', {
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
          theme:'album_art',bgMode:'art_blur',numBars:512,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'off',showSpectrum:true,showGrid:true
        },artTiled: {
          theme:'album_art_tiled',bgMode:'art_tiled',numBars:512,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'off',showSpectrum:true,showGrid:true
        },butterfly: {
          theme:'dsotm',bgMode:'oled',numBars:2048,showPeaks:true,peakSpeed:'medium',mirrorMode:true,showScope:true,showStars:false,vuMode:'off',showSpectrum:true,showGrid:false
        },studio: {
          theme:'classic_vu',bgMode:'charcoal',numBars:128,showPeaks:true,peakSpeed:'fast',mirrorMode:false,showScope:false,showStars:false,vuMode:'bars',showSpectrum:true,showGrid:true
        },scope: {
          theme:'dsotm',bgMode:'oled',numBars:64,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:true,showStars:false,vuMode:'off',showSpectrum:false,showGrid:false
        },analog: {
          theme:'fire',bgMode:'amber',numBars:64,showPeaks:false,peakSpeed:'medium',mirrorMode:false,showScope:false,showStars:false,vuMode:'analog',showSpectrum:false,showGrid:false
        },cosmos: {
          theme:'ice',bgMode:'midnight',numBars:256,showPeaks:true,peakSpeed:'slow',mirrorMode:true,showScope:false,showStars:true,vuMode:'off',showSpectrum:true,showGrid:false
        }
      };var pr=(p.indexOf('usr:')===0)?userPresets[p.slice(4)]:map[p];if(!pr)return;for(var k in pr)cfg[k]=pr[k];syncDrawer();window.saSaveCfg();document.getElementById('sa-cfg-preset').value=p;if(del)del.style.display=(p.indexOf('usr:')===0?'inline-block':'none');
    };var userDefaultCfg=null;window.saSaveDefault=function() {
      window.saSaveCfg();fetch('/plugins/SpectrumAnalyser/save_default.json').then(function(r) {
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
      cfg.bgMode=document.getElementById('sa-cfg-bg').value;cfg.numBars=parseInt(document.getElementById('sa-cfg-bars').value,10)||64;cfg.vuMode=document.getElementById('sa-cfg-vu').value;cfg.showSpectrum=document.getElementById('sa-cfg-spectrum').checked;cfg.showPeaks=document.getElementById('sa-cfg-peaks').checked;cfg.peakSpeed=document.getElementById('sa-cfg-speed').value;cfg.stereoSplit=document.getElementById('sa-cfg-stereo').value;cfg.mirrorMode=document.getElementById('sa-cfg-mirror').checked;cfg.showScope=document.getElementById('sa-cfg-scope').checked;cfg.showStars=document.getElementById('sa-cfg-stars').checked;cfg.autoHide=document.getElementById('sa-cfg-autohide').checked;cfg.showCover=document.getElementById('sa-cfg-cover').checked;cfg.showGrid=document.getElementById('sa-cfg-grid').checked;cfg.heightColor=document.getElementById('sa-cfg-hgrad').checked;cfg.hCol1=document.getElementById('sa-cfg-hc1').value;cfg.hCol2=document.getElementById('sa-cfg-hc2').value;cfg.hCol3=document.getElementById('sa-cfg-hc3').value;cfg.xoverCount=parseInt(document.getElementById('sa-cfg-xcount').value,10)||0;cfg.xover1=parseInt(document.getElementById('sa-cfg-x1').value,10)||80;cfg.xover2=parseInt(document.getElementById('sa-cfg-x2').value,10)||2500;cfg.xover3=parseInt(document.getElementById('sa-cfg-x3').value,10)||8000;cfg.xCol1=document.getElementById('sa-cfg-xc1').value;cfg.xCol2=document.getElementById('sa-cfg-xc2').value;cfg.xCol3=document.getElementById('sa-cfg-xc3').value;cfg.xCol4=document.getElementById('sa-cfg-xc4').value;cfg.fpsLimit=parseInt(document.getElementById('sa-cfg-fps').value,10)||0;cfg.showFormat=document.getElementById('sa-cfg-fmt').checked;var ov=parseFloat(document.getElementById('sa-cfg-offset').value);if(!isNaN(ov))cfg.syncOffset=ov;var sm=parseFloat(document.getElementById('sa-cfg-smooth').value);if(!isNaN(sm))cfg.smoothing=sm;var tl=parseFloat(document.getElementById('sa-cfg-tilt').value);if(!isNaN(tl))cfg.tiltDb=tl;var mn=parseFloat(document.getElementById('sa-cfg-mindb').value);if(!isNaN(mn))cfg.minDb=mn;var mx=parseFloat(document.getElementById('sa-cfg-maxdb').value);if(!isNaN(mx))cfg.maxDb=mx;cfg.customC1=document.getElementById('sa-cfg-c1').value;cfg.customC2=document.getElementById('sa-cfg-c2').value;cfg.customC3=document.getElementById('sa-cfg-c3').value;cfg.hdArt=document.getElementById('sa-cfg-hdart').checked;document.getElementById('sa-custom-cols').style.display=(cfg.theme==='custom'?'flex':'none');applyAnalyserParams();bumpIdle();var qs='theme='+encodeURIComponent(cfg.theme)+'&bgMode='+encodeURIComponent(cfg.bgMode)+'&numBars='+cfg.numBars+'&vuMode='+encodeURIComponent(cfg.vuMode)+'&showSpectrum='+(cfg.showSpectrum?1:0)+'&showPeaks='+(cfg.showPeaks?1:0)+'&peakSpeed='+encodeURIComponent(cfg.peakSpeed)+'&stereoSplit='+encodeURIComponent(cfg.stereoSplit)+'&mirrorMode='+(cfg.mirrorMode?1:0)+'&showScope='+(cfg.showScope?1:0)+'&showStars='+(cfg.showStars?1:0)+'&autoHide='+(cfg.autoHide?1:0)+'&showCover='+(cfg.showCover?1:0)+'&showGrid='+(cfg.showGrid?1:0)+'&syncOffset='+encodeURIComponent(cfg.syncOffset)+'&smoothing='+encodeURIComponent(cfg.smoothing)+'&tiltDb='+encodeURIComponent(cfg.tiltDb)+'&minDb='+encodeURIComponent(cfg.minDb)+'&maxDb='+encodeURIComponent(cfg.maxDb)+'&customC1='+encodeURIComponent(cfg.customC1)+'&customC2='+encodeURIComponent(cfg.customC2)+'&customC3='+encodeURIComponent(cfg.customC3)+'&hdArt='+(cfg.hdArt?1:0);fetch('/plugins/SpectrumAnalyser/save_prefs.json?'+qs).catch(function() {
      }
      );
    };function applyAnalyserParams() {
      var sm=Math.max(0,Math.min(0.95,cfg.smoothing)),mn=Math.max(-110,Math.min(-40,cfg.minDb)),mx=Math.max(mn+10,Math.min(0,cfg.maxDb));var list=[analyser,analyserL,analyserR];for(var i=0;i<list.length;i++) {
        if(list[i]) {
          list[i].smoothingTimeConstant=sm;list[i].minDecibels=mn;list[i].maxDecibels=mx;
        }
      }
    }
    function syncDrawer() {
      document.getElementById('sa-cfg-theme').value=cfg.theme;document.getElementById('sa-cfg-bg').value=cfg.bgMode;document.getElementById('sa-cfg-bars').value=String(cfg.numBars);document.getElementById('sa-cfg-vu').value=cfg.vuMode;document.getElementById('sa-cfg-spectrum').checked=cfg.showSpectrum;document.getElementById('sa-cfg-peaks').checked=cfg.showPeaks;document.getElementById('sa-cfg-speed').value=cfg.peakSpeed;document.getElementById('sa-cfg-stereo').value=cfg.stereoSplit;document.getElementById('sa-cfg-mirror').checked=cfg.mirrorMode;document.getElementById('sa-cfg-scope').checked=cfg.showScope;document.getElementById('sa-cfg-stars').checked=cfg.showStars;document.getElementById('sa-cfg-autohide').checked=cfg.autoHide;document.getElementById('sa-cfg-cover').checked=cfg.showCover;document.getElementById('sa-cfg-grid').checked=cfg.showGrid;document.getElementById('sa-cfg-offset').value=cfg.syncOffset;document.getElementById('sa-cfg-smooth').value=cfg.smoothing;document.getElementById('sa-cfg-tilt').value=cfg.tiltDb;document.getElementById('sa-cfg-mindb').value=cfg.minDb;document.getElementById('sa-cfg-maxdb').value=cfg.maxDb;document.getElementById('sa-cfg-c1').value=cfg.customC1;document.getElementById('sa-cfg-c2').value=cfg.customC2;document.getElementById('sa-cfg-c3').value=cfg.customC3;document.getElementById('sa-cfg-hdart').checked=cfg.hdArt;document.getElementById('sa-custom-cols').style.display=(cfg.theme==='custom'?'flex':'none');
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
        var AC=window.AudioContext||window.webkitAudioContext;audioCtx=new AC();analyser=audioCtx.createAnalyser();analyser.fftSize=16384;analyser.minDecibels=-85;analyser.maxDecibels=-12;analyser.smoothingTimeConstant=0.08;var splitter=audioCtx.createChannelSplitter(2);analyserL=audioCtx.createAnalyser();analyserL.fftSize=16384;analyserR=audioCtx.createAnalyser();analyserR.fftSize=16384;applyAnalyserParams();gainNode=audioCtx.createGain();gainNode.gain.value=0;source=audioCtx.createMediaElementSource(audio);var sourceB=audioCtx.createMediaElementSource(audioB);source.connect(analyser);source.connect(splitter);sourceB.connect(analyser);sourceB.connect(splitter);splitter.connect(analyserL,0);splitter.connect(analyserR,1);analyser.connect(gainNode);gainNode.connect(audioCtx.destination);
      }
      if(audioCtx.state==='suspended'){audioCtx.resume();startBtn.textContent='Click Anywhere to Wake Audio';startBtn.style.display='block';}else{startBtn.style.display='none';}isRunning=true;bumpIdle();resizeCanvas();draw();pollStatus();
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
      var key=(artist||'')+'|'+(album||'');if(!cfg.hdArt||!artist||key===lastArtKey)return;lastArtKey=key;var q=encodeURIComponent(artist+' '+(album||''));fetch('https://apple.com').then(function(r) {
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
    function pollStatus() {
      if(!isRunning||!document.getElementById('sa-visualizer'))return;var q=playerId?'?player='+encodeURIComponent(playerId):'';fetch('/plugins/SpectrumAnalyser/status.json'+q).then(function(r) {
        return r.json();
      }
      ).then(function(data) {
        if(data.player)playerId=data.player;if(data.config&&data.config.userDefault)userDefaultCfg=data.config.userDefault;if(data.config&&data.config.userPresets) {
          userPresets=data.config.userPresets;renderUserPresets();
        }
        if(data.config&&(Date.now()-lastSaveTime>2500)) {
          cfg.theme=data.config.theme||'cyan_purple';cfg.bgMode=data.config.bgMode||'charcoal';cfg.numBars=parseInt(data.config.numBars,10)||64;cfg.vuMode=data.config.vuMode||'off';cfg.showSpectrum=(data.config.showSpectrum===undefined)?true:!!data.config.showSpectrum;cfg.showPeaks=!!data.config.showPeaks;cfg.peakSpeed=data.config.peakSpeed||'medium';cfg.stereoSplit=data.config.stereoSplit||'off';cfg.mirrorMode=!!data.config.mirrorMode;cfg.showScope=!!data.config.showScope;cfg.showStars=!!data.config.showStars;cfg.autoHide=!!data.config.autoHide;cfg.showCover=!!data.config.showCover;cfg.showGrid=!!data.config.showGrid;cfg.syncOffset=parseFloat(data.config.syncOffset);if(isNaN(cfg.syncOffset))cfg.syncOffset=0.30;if(data.config.smoothing!==undefined)cfg.smoothing=parseFloat(data.config.smoothing);if(data.config.tiltDb!==undefined)cfg.tiltDb=parseFloat(data.config.tiltDb);if(data.config.minDb!==undefined)cfg.minDb=parseFloat(data.config.minDb);if(data.config.maxDb!==undefined)cfg.maxDb=parseFloat(data.config.maxDb);if(data.config.customC1)cfg.customC1=data.config.customC1;if(data.config.customC2)cfg.customC2=data.config.customC2;if(data.config.customC3)cfg.customC3=data.config.customC3;if(data.config.hdArt!==undefined)cfg.hdArt=!!data.config.hdArt;if(data.config.showFormat!==undefined)cfg.showFormat=!!data.config.showFormat;if(data.config.fpsLimit!==undefined)cfg.fpsLimit=parseInt(data.config.fpsLimit,10)||0;if(data.config.heightColor!==undefined)cfg.heightColor=!!data.config.heightColor;if(data.config.hCol1)cfg.hCol1=data.config.hCol1;if(data.config.hCol2)cfg.hCol2=data.config.hCol2;if(data.config.hCol3)cfg.hCol3=data.config.hCol3;if(data.config.xoverCount!==undefined)cfg.xoverCount=parseInt(data.config.xoverCount,10)||0;if(data.config.xover1)cfg.xover1=parseInt(data.config.xover1,10);if(data.config.xover2)cfg.xover2=parseInt(data.config.xover2,10);if(data.config.xover3)cfg.xover3=parseInt(data.config.xover3,10);if(data.config.xCol1)cfg.xCol1=data.config.xCol1;if(data.config.xCol2)cfg.xCol2=data.config.xCol2;if(data.config.xCol3)cfg.xCol3=data.config.xCol3;if(data.config.xCol4)cfg.xCol4=data.config.xCol4;applyAnalyserParams();
        }
        if(!document.getElementById('sa-drawer').classList.contains('open'))syncDrawer();isPlayingState=!!data.playing;var pb=document.getElementById('sa-play-btn');if(pb)pb.innerHTML=isPlayingState?'<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>':'<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';if(data.playing) {
          trackDuration=parseFloat(data.duration)||0;streamUnsupported=(data.streamable===0||data.streamable===false);isLiveStream=!!data.isLive;fallbackPos=parseFloat(data.position)||0;fallbackPollAt=performance.now();document.getElementById('sa-title').textContent=data.title;var fe=document.getElementById('sa-fmt');if(fe){if(cfg.showFormat&&data.format){fe.textContent=data.format;fe.style.display='inline-block';}else{fe.style.display='none';}}document.getElementById('sa-artist').textContent=data.artist;updateCover(cfg.showCover,data.coverid,data.artist,data.album);if(streamUnsupported){var msg='Spectrum analysis unavailable for proprietary streaming services (local files & HTTP radio supported)';ctx.save();ctx.font='600 13px sans-serif';var tw=ctx.measureText(msg).width,bw=Math.min(canvasWidth-32,tw+36),bh=42,bx=(canvasWidth-bw)*0.5,by=(canvasHeight-bh)*0.5;ctx.fillStyle='rgba(10,14,22,0.92)';ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(bx,by,bw,bh,10);ctx.fill();ctx.stroke();ctx.fillStyle='#f1f5f9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(msg,canvasWidth*0.5,canvasHeight*0.5,bw-20);ctx.restore();}if(cfg.vuMode&&cfg.vuMode!=='off')drawVU(cfg.vuMode,!showSpec&&!cfg.showScope);
    }
  };
}
)();
