/* =============================================================================
   EMPYREAN INTERNATIONAL — STATUS MODULE  (v2 — Full Overhaul)
   app-status.js

   FIXED & OVERHAULED FEATURES
   ────────────────────────────
   1.  Viewers panel — expandable list like WhatsApp, shows avatar + name + time
   2.  Direct chat from viewers panel — message any viewer instantly
   3.  Retweet with toggle + count update + notification
   4.  Bubble like — floating heart animation on like
   5.  Profile navigation — click avatar OR name → goes to that user's profile
   6.  Video 3-min cap + auto-split — longer videos split into ≤3min segments
   7.  Facebook/WhatsApp-style video preview — autoplay muted, controls visible,
       no black box, correct aspect ratio
   8.  All viewer buttons fully wired and working
   ============================================================================= */

(function empyreanStatusModule() {
    'use strict';

    if (window._empyreanStatusLoaded) { return; }
    window._empyreanStatusLoaded = true;

    function _S()       { return window.EmpState || {}; }
    function _us()      { return _S().userState || window.userState || {}; }
    function _isGuest() { var s = _S(); return s.isGuest != null ? s.isGuest : (window.isGuest !== undefined ? window.isGuest : true); }
    function _esc(s)    { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
    function _notify(m, t) { if (typeof window.showNotification === 'function') window.showNotification(m, t || 'info'); }

    var STATUS_MAX_S      = 180;
    var STATUS_EXPIRY_MS  = 24 * 60 * 60 * 1000;
    var STATUS_IMG_MS     = 5000;

    /* =========================================================================
       STYLES
       ========================================================================= */
    (function _injectStyles() {
        if (document.getElementById('_emp_status_v2_style')) return;
        var el = document.createElement('style');
        el.id = '_emp_status_v2_style';
        el.textContent = [
            '#status-viewer-modal{position:fixed;inset:0;background:rgba(0,0,0,0.97);display:none;align-items:center;justify-content:center;z-index:9999;}',
            '#status-viewer-modal.show{display:flex;}',
            '.status-viewer-content{position:relative;width:100%;max-width:420px;height:100dvh;max-height:780px;background:#111;border-radius:0;overflow:hidden;display:flex;flex-direction:column;}',
            '@media(min-width:600px){.status-viewer-content{border-radius:16px;max-height:90vh;}}',
            '#status-progress-bars{position:absolute;top:0;left:0;right:0;z-index:10;display:flex;gap:3px;padding:10px 10px 0;}',
            '.status-progress-seg{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,0.3);overflow:hidden;}',
            '.status-progress-seg .spfill{height:100%;width:0%;background:white;border-radius:2px;}',
            '.status-top-bar{position:absolute;top:18px;left:0;right:0;z-index:5;display:flex;align-items:center;gap:10px;padding:8px 12px;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,transparent 100%);}',
            '.status-user-mini-avatar{width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.8);flex-shrink:0;cursor:pointer;}',
            '#status-viewer-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;}',
            '#status-viewer-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;background:#000;}',
            '#status-viewer-text-only{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:30px;font-size:1.4rem;font-weight:700;color:white;text-align:center;}',
            '.status-close-btn{position:absolute;top:14px;right:12px;z-index:15;background:rgba(0,0,0,0.5);border:none;color:white;border-radius:50%;width:34px;height:34px;font-size:1.2rem;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px);}',
            '#status-prev-btn,#status-next-btn{position:absolute;top:50%;transform:translateY(-50%);background:rgba(255,255,255,0.18);border:none;color:white;border-radius:50%;width:36px;height:36px;cursor:pointer;font-size:1.1rem;display:flex;align-items:center;justify-content:center;z-index:8;backdrop-filter:blur(4px);}',
            '#status-prev-btn{left:8px;}',
            '#status-next-btn{right:8px;}',
            '#status-action-bar{position:absolute;top:72px;right:12px;display:flex;flex-direction:column;gap:8px;z-index:8;}',
            '#status-view-profile-btn,#status-chat-btn{border:none;color:white;border-radius:50px;padding:6px 12px;font-size:0.72rem;cursor:pointer;display:flex;align-items:center;gap:6px;backdrop-filter:blur(8px);white-space:nowrap;}',
            '#status-view-profile-btn{background:rgba(0,0,0,0.55);}',
            '#status-chat-btn{background:rgba(27,43,139,0.75);}',
            '.status-reply-bar{position:absolute;bottom:0;left:0;right:0;z-index:8;display:flex;align-items:center;gap:8px;padding:10px 14px 18px;background:linear-gradient(to top,rgba(0,0,0,0.7) 0%,transparent 100%);}',
            '.status-reply-bar input{flex:1;background:rgba(255,255,255,0.17);border:none;border-radius:24px;padding:10px 16px;color:white;font-size:0.88rem;outline:none;}',
            '.status-reply-bar input::placeholder{color:rgba(255,255,255,0.5);}',
            '.status-reply-send{background:var(--accent-color,#00D4AA);border:none;border-radius:50%;width:38px;height:38px;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
            '#status-heart-btn{background:none;border:none;color:white;font-size:1.3rem;cursor:pointer;display:flex;align-items:center;gap:4px;padding:6px;flex-shrink:0;transition:transform 0.15s;}',
            '#status-heart-btn.liked i{color:#f87171;}',
            '#status-heart-btn:active{transform:scale(1.3);}',
            '#status-retweet-btn-html{display:inline-flex;align-items:center;gap:5px;background:rgba(0,0,0,0.45);border:none;color:white;border-radius:50px;padding:5px 12px;cursor:pointer;font-size:0.78rem;transition:background 0.15s,color 0.15s;flex-shrink:0;}',
            '#status-retweet-btn-html.retweeted{color:#00D4AA;background:rgba(0,212,170,0.15);}',
            '#status-viewer-count-badge{display:none;cursor:pointer;align-items:center;gap:4px;background:rgba(0,0,0,0.45);border-radius:50px;padding:4px 10px;flex-shrink:0;}',
            '#status-viewer-count-badge:hover{background:rgba(0,0,0,0.65);}',
            '#status-viewers-panel{position:absolute;bottom:0;left:0;right:0;z-index:20;background:rgba(18,18,28,0.97);backdrop-filter:blur(12px);border-radius:18px 18px 0 0;max-height:65%;overflow-y:auto;transform:translateY(100%);transition:transform 0.3s cubic-bezier(.4,0,.2,1);scrollbar-width:none;padding-bottom:env(safe-area-inset-bottom,0);}',
            '#status-viewers-panel.open{transform:translateY(0)!important;display:block!important;}',
            '#status-viewers-panel::-webkit-scrollbar{display:none;}',
            '.svp-header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid rgba(255,255,255,0.08);position:sticky;top:0;background:rgba(18,18,28,0.97);}',
            '.svp-title{color:white;font-size:0.9rem;font-weight:700;display:flex;align-items:center;gap:7px;}',
            '.svp-close{background:none;border:none;color:rgba(255,255,255,0.7);cursor:pointer;font-size:1.2rem;padding:4px 8px;line-height:1;}',
            '.svp-list{padding:8px 0;}',
            '.viewer-row{display:flex;align-items:center;gap:11px;padding:9px 16px;cursor:pointer;transition:background 0.15s;}',
            '.viewer-row:hover{background:rgba(255,255,255,0.06);}',
            '.viewer-row-avatar{width:38px;height:38px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1.5px solid rgba(255,255,255,0.15);}',
            '.viewer-row-info{flex:1;overflow:hidden;}',
            '.viewer-row-name{color:rgba(255,255,255,0.9);font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
            '.viewer-row-time{color:rgba(255,255,255,0.45);font-size:0.72rem;margin-top:1px;}',
            '.viewer-chat-btn{background:rgba(27,43,139,0.7);border:none;color:white;border-radius:50px;padding:5px 12px;font-size:0.72rem;cursor:pointer;display:flex;align-items:center;gap:5px;flex-shrink:0;white-space:nowrap;transition:background 0.15s;}',
            '.viewer-chat-btn:hover{background:rgba(27,43,139,0.95);}',
            '.svp-empty{color:rgba(255,255,255,0.4);font-size:0.85rem;text-align:center;padding:24px 16px;}',
            '.heart-bubble{position:absolute;pointer-events:none;z-index:50;font-size:1.4rem;opacity:1;transition:transform 1.1s ease-out,opacity 1.1s ease-out;}',
            '#create-status-modal{position:fixed;inset:0;background:rgba(0,0,0,0.65);display:none;align-items:center;justify-content:center;z-index:9000;backdrop-filter:blur(4px);}',
            '#create-status-modal.show{display:flex;}',
            '.create-status-card{background:white;border-radius:20px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,0.3);width:100%;max-width:480px;max-height:90vh;overflow-y:auto;}',
            '#status-file-preview{display:none;width:100%;position:relative;border-radius:14px;overflow:hidden;background:#000;margin-top:10px;min-height:180px;}',
            '#status-file-preview video{width:100%;max-height:360px;object-fit:cover;display:block;border-radius:0;}',
            '#status-file-preview img{width:100%;max-height:360px;object-fit:cover;display:block;border-radius:0;}',
            '.sp-remove-btn{position:absolute;top:10px;right:10px;background:rgba(0,0,0,0.6);color:white;border:none;border-radius:50%;width:30px;height:30px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:0.82rem;backdrop-filter:blur(4px);z-index:5;}',
            '.sp-duration-badge{position:absolute;bottom:10px;left:12px;background:rgba(0,0,0,0.65);color:white;font-size:0.75rem;font-weight:700;padding:3px 9px;border-radius:10px;z-index:5;}',
            '.sp-split-notice{position:absolute;top:10px;left:10px;background:rgba(0,212,170,0.85);color:white;font-size:0.72rem;font-weight:700;padding:3px 9px;border-radius:10px;z-index:5;display:flex;align-items:center;gap:4px;}',
            '.sp-count-badge{position:absolute;bottom:10px;right:12px;background:rgba(0,0,0,0.65);color:white;font-size:0.78rem;font-weight:700;padding:3px 9px;border-radius:10px;z-index:5;}',
            '.status-avatar-ring.viewed{opacity:0.5;}',
            '.status-text-overlay{position:absolute;bottom:80px;left:0;right:0;text-align:center;color:white;font-size:0.9rem;padding:0 20px;text-shadow:0 1px 4px rgba(0,0,0,0.8);z-index:6;pointer-events:none;}',

            /* ── WhatsApp-style Status Preview Peek Card ── */
            '#status-peek-overlay{position:fixed;inset:0;z-index:8888;background:rgba(0,0,0,0);pointer-events:none;transition:background 0.25s;}',
            '#status-peek-overlay.active{background:rgba(0,0,0,0.55);pointer-events:all;}',
            '#status-peek-card{position:fixed;bottom:-100%;left:50%;transform:translateX(-50%);width:calc(100% - 24px);max-width:400px;background:#1a1a2e;border-radius:24px 24px 16px 16px;overflow:hidden;z-index:8889;transition:bottom 0.32s cubic-bezier(0.34,1.4,0.64,1);box-shadow:0 -4px 40px rgba(0,0,0,0.6);}',
            '#status-peek-card.show{bottom:24px;}',
            '.spk-media{position:relative;width:100%;height:340px;background:#000;overflow:hidden;}',
            '.spk-media img,.spk-media video{width:100%;height:100%;object-fit:cover;display:block;}',
            '.spk-media-blur{position:absolute;inset:0;background:rgba(0,0,0,0.18);backdrop-filter:blur(0px);}',
            '.spk-gradient{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.85) 0%,rgba(0,0,0,0.1) 55%,transparent 100%);}',
            '.spk-play-badge{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(255,255,255,0.25);backdrop-filter:blur(8px);border-radius:50%;width:56px;height:56px;display:flex;align-items:center;justify-content:center;color:white;font-size:1.4rem;pointer-events:none;}',
            '.spk-segments{position:absolute;top:12px;left:12px;right:12px;display:flex;gap:4px;}',
            '.spk-seg-dot{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,0.35);}',
            '.spk-seg-dot.active{background:white;}',
            '.spk-seg-dot.done{background:rgba(255,255,255,0.75);}',
            '.spk-info{position:absolute;bottom:0;left:0;right:0;padding:14px 16px 16px;}',
            '.spk-user-row{display:flex;align-items:center;gap:10px;margin-bottom:10px;}',
            '.spk-avatar{width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.8);flex-shrink:0;}',
            '.spk-name{color:white;font-size:0.95rem;font-weight:700;line-height:1.2;}',
            '.spk-time{color:rgba(255,255,255,0.55);font-size:0.72rem;margin-top:1px;}',
            '.spk-caption{color:rgba(255,255,255,0.85);font-size:0.82rem;margin-bottom:10px;line-height:1.4;max-height:2.8em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}',
            '.spk-actions{display:flex;gap:8px;}',
            '.spk-open-btn{flex:1;background:var(--accent-color,#00D4AA);border:none;color:white;border-radius:50px;padding:11px 18px;font-size:0.88rem;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;letter-spacing:0.3px;}',
            '.spk-chat-btn{background:rgba(27,43,139,0.85);border:none;color:white;border-radius:50px;padding:11px 18px;font-size:0.88rem;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;}',
            '.spk-dismiss{position:absolute;top:14px;right:14px;background:rgba(0,0,0,0.5);border:none;color:white;border-radius:50%;width:32px;height:32px;font-size:0.85rem;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px);z-index:5;}',
            '.spk-count-pill{position:absolute;top:14px;left:14px;background:rgba(0,0,0,0.55);color:white;font-size:0.72rem;font-weight:700;padding:3px 9px;border-radius:10px;display:flex;align-items:center;gap:5px;backdrop-filter:blur(4px);}',

            /* ── Status bar ring colours ── */
            '.status-avatar-ring:not(.viewed):not(.add-own){border:2.5px solid #00D4AA;}',
            '.status-item{-webkit-tap-highlight-color:transparent;}',
        ].join('');
        document.head.appendChild(el);
    })();


    /* =========================================================================
       §0  WHATSAPP-STYLE STATUS PEEK PREVIEW
       ========================================================================= */
    var _peekTimer   = null;
    var _peekUid     = null;
    var _peekAnimEl  = null;

    function _ensurePeekDOM() {
        if (document.getElementById('status-peek-overlay')) return;
        var overlay = document.createElement('div');
        overlay.id = 'status-peek-overlay';
        overlay.innerHTML =
            '<div id="status-peek-card">'
            + '<div class="spk-media" id="spk-media-wrap"></div>'
            + '<button class="spk-dismiss" id="spk-dismiss-btn"><i class="fas fa-times"></i></button>'
            + '<div style="padding:14px 16px 18px;" id="spk-bottom">'
            + '  <div class="spk-user-row">'
            + '    <img class="spk-avatar" id="spk-avatar" src="" alt="">'
            + '    <div>'
            + '      <div class="spk-name" id="spk-name"></div>'
            + '      <div class="spk-time" id="spk-time"></div>'
            + '    </div>'
            + '  </div>'
            + '  <div class="spk-caption" id="spk-caption"></div>'
            + '  <div class="spk-actions">'
            + '    <button class="spk-open-btn" id="spk-open-btn"><i class="fas fa-play"></i> View Status</button>'
            + '    <button class="spk-chat-btn" id="spk-chat-btn"><i class="fas fa-comment"></i> Reply</button>'
            + '  </div>'
            + '</div>'
            + '</div>';
        document.body.appendChild(overlay);

        /* Dismiss on overlay click */
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) _closePeek();
        });
        document.getElementById('spk-dismiss-btn').addEventListener('click', _closePeek);
        document.getElementById('spk-open-btn').addEventListener('click', function() {
            var idx = parseInt(document.getElementById('status-peek-card').dataset.statusIdx || '0', 10);
            _closePeek();
            openStatusViewer(idx);
        });
        document.getElementById('spk-chat-btn').addEventListener('click', function() {
            if (_isGuest()) { _notify('Log in to reply', 'info'); return; }
            var uid = document.getElementById('status-peek-card').dataset.uid || '';
            _closePeek();
            _openChat(uid);
        });
    }

    function _openPeek(su, statusIdx) {
        _ensurePeekDOM();
        var card    = document.getElementById('status-peek-card');
        var overlay = document.getElementById('status-peek-overlay');
        if (!card || !overlay) return;

        card.dataset.statusIdx = statusIdx;
        card.dataset.uid       = su.userId || '';

        /* Pick latest live item */
        var items = (su.items || []).filter(function(it){
            return !it.createdAt || (Date.now() - new Date(it.createdAt).getTime() < STATUS_EXPIRY_MS);
        });
        if (!items.length) return;
        var item = items[0];

        /* ── Media area ── */
        var wrap = document.getElementById('spk-media-wrap');
        wrap.innerHTML = '';

        /* Segment dots */
        if (items.length > 1) {
            var dotsEl = document.createElement('div');
            dotsEl.className = 'spk-segments';
            items.forEach(function(_, i) {
                var d = document.createElement('div');
                d.className = 'spk-seg-dot' + (i === 0 ? ' active' : '');
                dotsEl.appendChild(d);
            });
            wrap.appendChild(dotsEl);
        }

        /* Count pill */
        var pill = document.createElement('div');
        pill.className = 'spk-count-pill';
        pill.innerHTML = '<i class="fas fa-images"></i>' + items.length + (items.length === 1 ? ' update' : ' updates');
        wrap.appendChild(pill);

        /* Media */
        if (item.type === 'video' && item.url) {
            var vid = document.createElement('video');
            vid.src = item.url;
            vid.muted = true;
            vid.autoplay = true;
            vid.loop = true;
            vid.playsInline = true;
            vid.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
            wrap.appendChild(vid);
            /* Play badge */
            var pb = document.createElement('div');
            pb.className = 'spk-play-badge';
            pb.innerHTML = '<i class="fas fa-play" style="margin-left:3px;"></i>';
            wrap.appendChild(pb);
        } else if (item.type === 'text' || (!item.url && item.content)) {
            var txtDiv = document.createElement('div');
            txtDiv.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:24px;font-size:1.5rem;font-weight:800;color:white;text-align:center;background:' + (item.bg || 'linear-gradient(135deg,#0A0F1E,#1C2845)') + ';';
            txtDiv.textContent = item.content || '';
            wrap.appendChild(txtDiv);
        } else if (item.url) {
            var img = document.createElement('img');
            img.src = item.url;
            img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
            img.onerror = function(){ this.style.display='none'; };
            wrap.appendChild(img);
        } else {
            /* Fallback gradient */
            var fbd = document.createElement('div');
            fbd.style.cssText = 'width:100%;height:100%;background:linear-gradient(135deg,#0A0F1E,#1B2B8B);display:flex;align-items:center;justify-content:center;';
            fbd.innerHTML = '<i class="fas fa-circle-notch" style="color:rgba(255,255,255,0.3);font-size:2rem;"></i>';
            wrap.appendChild(fbd);
        }

        /* Gradient overlay */
        var grad = document.createElement('div');
        grad.className = 'spk-gradient';
        wrap.appendChild(grad);

        /* ── Info area ── */
        var av  = document.getElementById('spk-avatar');
        var nm  = document.getElementById('spk-name');
        var tm  = document.getElementById('spk-time');
        var cap = document.getElementById('spk-caption');

        if (av) { av.src = su.avatar || ''; av.onerror = function(){ this.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(su.name||'U') + '&background=1B2B8B&color=fff&size=42'; }; }
        if (nm) nm.textContent = su.name || 'User';
        if (tm) tm.textContent = item.createdAt ? _timeAgo(item.createdAt) : (item.time || 'Just now');
        if (cap) {
            cap.textContent = (item.content && item.type !== 'text') ? item.content : (item.type === 'text' ? '' : '');
            cap.style.display = cap.textContent ? 'block' : 'none';
        }

        /* Hide chat btn for own status */
        var myId = _us().id;
        var chatBtn = document.getElementById('spk-chat-btn');
        if (chatBtn) chatBtn.style.display = (su.userId === myId) ? 'none' : 'flex';

        /* Animate in */
        overlay.classList.add('active');
        /* Force reflow then slide up */
        card.style.bottom = '-100%';
        requestAnimationFrame(function(){
            requestAnimationFrame(function(){
                card.classList.add('show');
            });
        });
    }

    function _closePeek() {
        var card    = document.getElementById('status-peek-card');
        var overlay = document.getElementById('status-peek-overlay');
        if (card) {
            card.classList.remove('show');
            /* Stop any video */
            var vid = card.querySelector('video');
            if (vid) { try { vid.pause(); vid.src = ''; } catch(e){} }
        }
        if (overlay) overlay.classList.remove('active');
        clearTimeout(_peekTimer);
        _peekTimer = null;
    }

    /* Wire long-press / tap-hold on status items — called after DOM render */
    function _wirePeekOnItems(container) {
        container.addEventListener('pointerdown', function(e) {
            var item = e.target.closest('.status-item');
            if (!item || item.id === 'add-my-status-btn') return;
            clearTimeout(_peekTimer);
            _peekTimer = setTimeout(function() {
                var idx = parseInt(item.dataset.statusIdx, 10);
                var su  = (window.userStatuses || [])[idx];
                if (su) _openPeek(su, idx);
            }, 350); /* 350ms hold → peek */
        });
        container.addEventListener('pointerup',   function(){ clearTimeout(_peekTimer); });
        container.addEventListener('pointerleave',function(){ clearTimeout(_peekTimer); });
        container.addEventListener('pointermove', function(){ clearTimeout(_peekTimer); });
    }


    /* =========================================================================
       §1  RENDER STATUS BAR
       ========================================================================= */
    function renderStatusBar() {
        var container = document.getElementById('status-bar-inner');
        if (!container) return;

        var statuses = window.userStatuses || [];

        Array.from(container.children).forEach(function (c) {
            if (c.id !== 'add-my-status-btn') c.remove();
        });

        var viewedCache = {};
        try { viewedCache = JSON.parse(localStorage.getItem('emp_viewed_statuses') || '{}'); } catch(e) {}

        var myId = _us().id;

        var myStatus = statuses.find(function (s) { return myId && s.userId === myId; });
        var myRing   = document.querySelector('#add-my-status-btn .status-avatar-ring');
        if (myRing) {
            var hasItems = myStatus && myStatus.items && myStatus.items.length > 0;
            myRing.classList.toggle('add-own', !hasItems);
            myRing.classList.toggle('has-status', !!hasItems);
        }
        var myAvImg = document.getElementById('my-status-avatar-img');
        if (myAvImg && !_isGuest() && _us().avatar) myAvImg.src = _us().avatar;

        statuses.forEach(function (su, idx) {
            if (!su || !su.items || su.items.length === 0) return;
            var isOwn = myId && su.userId === myId;
            if (isOwn) return;

            if (viewedCache[su.userId]) su.viewed = true;

            var anyLive = su.items.some(function (it) {
                return !it.createdAt || (Date.now() - new Date(it.createdAt).getTime() < STATUS_EXPIRY_MS);
            });
            if (!anyLive) return;

            var el = document.createElement('div');
            el.className = 'status-item';
            el.dataset.statusUid = su.userId;
            el.dataset.statusIdx = idx;
            el.style.cursor = 'pointer';
            el.innerHTML =
                '<div class="status-avatar-ring' + (su.viewed ? ' viewed' : '') + '">'
                + '<div class="status-avatar-inner">'
                + '<img src="' + _esc(su.avatar || '') + '" alt="' + _esc(su.name || 'User') + '" '
                + 'style="width:100%;height:100%;border-radius:50%;object-fit:cover;" '
                + 'onerror="this.src=\'https://ui-avatars.com/api/?name=U&background=1B2B8B&color=fff&size=52\'">'
                + '</div></div>'
                + '<span class="status-username">' + _esc((su.name || 'User').split(' ')[0]) + '</span>';

            el.addEventListener('click', function () { openStatusViewer(idx); });
            container.appendChild(el);
        });

        var sbc = document.getElementById('status-bar-container');
        if (sbc) { sbc.classList.add('visible'); sbc.style.display = 'block'; }

        /* Wire long-press peek on the freshly rendered items */
        if (!container._peekWired) {
            container._peekWired = true;
            _wirePeekOnItems(container);
        }
    }
    window.renderStatusBar = renderStatusBar;


    /* =========================================================================
       §2  STATUS VIEWER
       ========================================================================= */
    var _advTimer   = null;
    var _progRaf    = null;
    var _progStart  = 0;
    var _progDurMs  = 0;
    var _currentFill = null;

    function openStatusViewer(userIdx) {
        var statuses = window.userStatuses || [];
        if (!statuses[userIdx]) return;
        window._currentStatusUser = userIdx;
        window._currentStatusIdx  = 0;

        var modal = document.getElementById('status-viewer-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'status-viewer-modal';
            document.body.appendChild(modal);
        }

        /* Always reset so buttons re-wire on every open */
        modal._v2BtnsWired = false;

        _rebuildViewerHTML(modal);
        _wireViewerButtons(modal);

        _showStatusItem(userIdx, 0);
        modal.style.display = 'flex';
        modal.classList.add('show');
        document.body.classList.add('modal-open');
        _recordView(userIdx, 0);
    }
    window._openStatusViewer = openStatusViewer;
    window.openStatusViewer  = openStatusViewer;

    function _rebuildViewerHTML(modal) {
        if (modal.querySelector('.status-viewer-content')) return;

        modal.innerHTML = [
            '<div class="status-viewer-content" id="status-viewer-content">',
            '  <div id="status-progress-bars"></div>',
            '  <div class="status-top-bar">',
            '    <img class="status-user-mini-avatar" id="status-viewer-avatar" src="" alt="user">',
            '    <div style="flex:1;min-width:0;">',
            '      <strong style="color:white;font-size:0.9rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;" id="status-viewer-name"></strong>',
            '      <span style="color:rgba(255,255,255,0.55);font-size:0.72rem;" id="status-viewer-time"></span>',
            '    </div>',
            '    <div id="status-viewer-count-badge" title="Who viewed">',
            '      <i class="fas fa-eye" style="color:rgba(255,255,255,0.8);font-size:0.8rem;"></i>',
            '      <span id="status-viewer-count-num" style="color:white;font-size:0.8rem;font-weight:700;">0</span>',
            '    </div>',
            '    <button id="status-retweet-btn-html" title="Retweet"><i class="fas fa-retweet"></i> <span id="status-retweet-count">0</span></button>',
            '    <button id="status-mute-btn-html" style="background:rgba(0,0,0,0.45);border:none;color:white;border-radius:50%;width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:0.9rem;flex-shrink:0;"><i class="fas fa-volume-up"></i></button>',
            '  </div>',
            '  <div id="status-action-bar">',
            '    <button id="status-view-profile-btn"><i class="fas fa-user"></i> Profile</button>',
            '    <button id="status-chat-btn"><i class="fas fa-comment"></i> Chat</button>',
            '  </div>',
            '  <button class="status-close-btn" id="status-viewer-close">&#x2715;</button>',
            '  <img id="status-viewer-img" alt="status">',
            '  <video id="status-viewer-video" playsinline></video>',
            '  <div id="status-viewer-text-only"></div>',
            '  <div class="status-text-overlay" id="status-text-caption"></div>',
            '  <div id="status-viewers-panel">',
            '    <div class="svp-header">',
            '      <span class="svp-title"><i class="fas fa-eye"></i> Viewers</span>',
            '      <button class="svp-close" id="close-status-viewers-panel">&#x2715;</button>',
            '    </div>',
            '    <div class="svp-list" id="status-viewers-list"></div>',
            '  </div>',
            '  <div class="status-reply-bar">',
            '    <input type="text" id="status-reply-input" placeholder="Reply…">',
            '    <button class="status-reply-send" id="status-reply-send-btn"><i class="fas fa-paper-plane"></i></button>',
            '    <button id="status-heart-btn"><i class="far fa-heart"></i><span id="status-like-count" style="font-size:0.8rem;"></span></button>',
            '  </div>',
            '  <button id="status-prev-btn">&#8249;</button>',
            '  <button id="status-next-btn">&#8250;</button>',
            '</div>',
        ].join('');
    }

    function _showStatusItem(userIdx, itemIdx) {
        _stopProgress();

        var statuses = window.userStatuses || [];
        var su = statuses[userIdx];
        if (!su) return;

        var items = (su.items || []).filter(function (it) {
            return !it.createdAt || (Date.now() - new Date(it.createdAt).getTime() < STATUS_EXPIRY_MS);
        });
        if (!items[itemIdx]) return;

        var item = items[itemIdx];
        window._currentStatusUser = userIdx;
        window._currentStatusIdx  = itemIdx;

        var modal = document.getElementById('status-viewer-modal');
        if (!modal) return;
        modal.dataset.currentUid      = su.userId || '';
        modal.dataset.currentStatusId = item.id || '';

        /* Avatar + name */
        var av = document.getElementById('status-viewer-avatar');
        var nm = document.getElementById('status-viewer-name');
        var tm = document.getElementById('status-viewer-time');

        if (av) {
            av.src = su.avatar || '';
            av.onerror = function () { this.src = 'https://ui-avatars.com/api/?name=U&background=1B2B8B&color=fff&size=52'; };
            av.onclick = _makeProfileHandler(su.userId);
        }
        if (nm) {
            nm.textContent = su.name || 'User';
            nm.onclick = _makeProfileHandler(su.userId);
        }
        if (tm) {
            tm.textContent = item.createdAt ? _timeAgo(item.createdAt) : (item.time || 'Just now');
        }

        /* Progress bars */
        var pbEl = document.getElementById('status-progress-bars');
        if (pbEl) {
            pbEl.innerHTML = '';
            items.forEach(function (_, i) {
                var seg = document.createElement('div');
                seg.className = 'status-progress-seg';
                if (i < itemIdx) seg.style.background = 'rgba(255,255,255,0.9)';
                var fill = document.createElement('div');
                fill.className = 'spfill';
                if (i < itemIdx) fill.style.width = '100%';
                seg.appendChild(fill);
                pbEl.appendChild(seg);
            });
        }

        /* Media elements */
        var imgEl = document.getElementById('status-viewer-img');
        var vidEl = document.getElementById('status-viewer-video');
        var txtEl = document.getElementById('status-viewer-text-only');
        var capEl = document.getElementById('status-text-caption');

        if (imgEl) imgEl.style.display = 'none';
        if (txtEl) txtEl.style.display = 'none';
        if (vidEl) {
            if (vidEl._segHandler) { vidEl.removeEventListener('timeupdate', vidEl._segHandler); vidEl._segHandler = null; }
            try { vidEl.pause(); vidEl.src = ''; vidEl.load(); } catch(e) {}
            vidEl.style.display = 'none';
        }

        var displayMs = STATUS_IMG_MS;

        if (item.type === 'video' && item.url && vidEl) {
            vidEl.style.display = 'block';
            vidEl.autoplay  = true;
            vidEl.playsInline = true;
            vidEl.controls  = false;

            var muteBtn = document.getElementById('status-mute-btn-html');
            if (muteBtn) {
                var muteIcon = muteBtn.querySelector('i');
                vidEl.muted = !!(muteIcon && muteIcon.className.includes('mute'));
            } else {
                vidEl.muted = false;
            }

            var metaFired = false;
            var metaFallback = setTimeout(function () {
                if (metaFired) return;
                metaFired = true;
                vidEl.play && vidEl.play().catch(function(){});
                _startProgress(items, itemIdx, userIdx, STATUS_MAX_S * 1000);
            }, 5000);

            vidEl.onloadedmetadata = function () {
                if (metaFired) return;
                metaFired = true;
                clearTimeout(metaFallback);

                var rawDur  = isFinite(vidEl.duration) ? vidEl.duration : STATUS_MAX_S;
                var segStart = item.startOffset != null ? item.startOffset : 0;
                var segEnd   = item.endOffset   != null ? item.endOffset   : rawDur;
                var segDur   = Math.min(segEnd - segStart, STATUS_MAX_S);
                if (segDur <= 0 || !isFinite(segDur)) segDur = STATUS_MAX_S;

                displayMs = segDur * 1000;
                vidEl.currentTime = segStart;
                vidEl.play && vidEl.play().catch(function(){});

                vidEl._segHandler = function () {
                    if (vidEl.currentTime >= segStart + segDur - 0.25) {
                        vidEl.removeEventListener('timeupdate', vidEl._segHandler);
                        vidEl._segHandler = null;
                        vidEl.pause();
                    }
                };
                vidEl.addEventListener('timeupdate', vidEl._segHandler);
                _startProgress(items, itemIdx, userIdx, displayMs);
            };

            vidEl.onerror = function () {
                clearTimeout(metaFallback);
                if (!metaFired) { metaFired = true; _startProgress(items, itemIdx, userIdx, STATUS_IMG_MS); }
            };

            vidEl.src = item.url;
            vidEl.load();

            _updateActionCounts(item, su);
            if (capEl) capEl.textContent = (item.content && item.type !== 'text') ? item.content : '';
            return;

        } else if (item.type === 'text' || (!item.url && item.content)) {
            if (txtEl) {
                txtEl.style.display = 'flex';
                txtEl.textContent   = item.content || '';
                txtEl.style.background = item.bg || 'linear-gradient(135deg,#0A0F1E,#1C2845)';
            }
        } else if (item.url) {
            if (imgEl) { imgEl.src = item.url; imgEl.style.display = 'block'; }
        }

        if (capEl) capEl.textContent = (item.type !== 'text' && item.content) ? item.content : '';
        _updateActionCounts(item, su);
        _startProgress(items, itemIdx, userIdx, displayMs);
    }

    function _makeProfileHandler(uid) {
        return function (e) {
            e && e.stopPropagation();
            if (!uid) return;
            _closeViewer();
            _goProfile(uid);
        };
    }

    function _timeAgo(iso) {
        var s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
        if (s < 60) return 'Just now';
        if (s < 3600) return Math.floor(s/60) + 'm ago';
        return Math.floor(s/3600) + 'h ago';
    }

    function _updateActionCounts(item, su) {
        var myId = _us().id;

        var heartBtn = document.getElementById('status-heart-btn');
        var likeCount = document.getElementById('status-like-count');
        var isLiked = !!(item.likedBy && myId && item.likedBy.includes(myId));
        if (heartBtn) {
            heartBtn.classList.toggle('liked', isLiked);
            var hi = heartBtn.querySelector('i');
            if (hi) { hi.className = isLiked ? 'fas fa-heart' : 'far fa-heart'; hi.style.color = isLiked ? '#f87171' : ''; }
        }
        if (likeCount) likeCount.textContent = (item.likes || 0) > 0 ? item.likes : '';

        var rtBtn = document.getElementById('status-retweet-btn-html');
        var rtCount = document.getElementById('status-retweet-count');
        var isRt = !!(item.retweetedBy && myId && item.retweetedBy.includes(myId));
        if (rtBtn) rtBtn.classList.toggle('retweeted', isRt);
        if (rtCount) rtCount.textContent = item.retweets || 0;

        var badge = document.getElementById('status-viewer-count-badge');
        var countNum = document.getElementById('status-viewer-count-num');
        var isOwn = su && myId && su.userId === myId;
        if (badge) badge.style.display = isOwn ? 'flex' : 'none';
        if (countNum) countNum.textContent = (item.viewers || []).length;

        var chatBtn = document.getElementById('status-chat-btn');
        var profBtn = document.getElementById('status-view-profile-btn');
        if (chatBtn) chatBtn.style.display = isOwn ? 'none' : 'flex';
        if (profBtn) profBtn.style.display  = isOwn ? 'none' : 'flex';

        var muteBtn2 = document.getElementById('status-mute-btn-html');
        var vidEl2   = document.getElementById('status-viewer-video');
        if (muteBtn2 && vidEl2) {
            var mIcon = muteBtn2.querySelector('i');
            if (mIcon) mIcon.className = vidEl2.muted ? 'fas fa-volume-mute' : 'fas fa-volume-up';
        }
    }


    /* =========================================================================
       §3  PROGRESS BAR
       ========================================================================= */
    function _stopProgress() {
        clearTimeout(_advTimer);
        if (_progRaf) { cancelAnimationFrame(_progRaf); _progRaf = null; }
        _currentFill = null;
    }

    function _startProgress(items, itemIdx, userIdx, durationMs) {
        _stopProgress();
        if (!durationMs || durationMs <= 0) durationMs = STATUS_IMG_MS;

        var pbEl = document.getElementById('status-progress-bars');
        var segs = pbEl ? pbEl.querySelectorAll('.status-progress-seg') : [];
        var fill = segs[itemIdx] ? segs[itemIdx].querySelector('.spfill') : null;
        _currentFill = fill;

        _progStart = performance.now();
        _progDurMs = durationMs;

        function _tick(now) {
            if (!_currentFill) return;
            var pct = Math.min(100, ((now - _progStart) / _progDurMs) * 100);
            _currentFill.style.width = pct + '%';
            if (pct < 100) { _progRaf = requestAnimationFrame(_tick); }
        }
        _progRaf = requestAnimationFrame(_tick);

        _advTimer = setTimeout(function () {
            _stopProgress();
            var nextItem = itemIdx + 1;
            if (nextItem < items.length) {
                _showStatusItem(userIdx, nextItem);
                _recordView(userIdx, nextItem);
            } else {
                var nextUser = userIdx + 1;
                var allStatuses = window.userStatuses || [];
                if (nextUser < allStatuses.length) {
                    openStatusViewer(nextUser);
                } else {
                    _closeViewer();
                }
            }
        }, durationMs);
    }


    /* =========================================================================
       §4  RECORD VIEW
       ========================================================================= */
    function _recordView(userIdx, itemIdx) {
        var statuses = window.userStatuses || [];
        var su = statuses[userIdx];
        if (!su) return;
        su.viewed = true;

        var items = (su.items || []).filter(function (it) {
            return !it.createdAt || (Date.now() - new Date(it.createdAt).getTime() < STATUS_EXPIRY_MS);
        });
        var item = items[itemIdx];
        if (!item) return;
        if (!item.viewers) item.viewers = [];

        var uid = _us().id;
        var viewedAt = new Date().toISOString();
        if (uid) {
            var existing = item.viewers.findIndex(function(v){ return (v && v.uid ? v.uid : v) === uid; });
            if (existing === -1) item.viewers.push({ uid: uid, time: viewedAt });
        }

        var docRef = su.docId || ('status-' + su.userId);
        if (window.fbDb && docRef) {
            try {
                window.fbDb.collection('statuses').doc(docRef)
                    .set({ viewed: true }, { merge: true })
                    .catch(function(e){ console.warn('[Status] view persist:', e.message); });
            } catch(e){}
        }
        try {
            var vc = JSON.parse(localStorage.getItem('emp_viewed_statuses') || '{}');
            vc[su.userId] = Date.now();
            localStorage.setItem('emp_viewed_statuses', JSON.stringify(vc));
        } catch(e){}

        var countNum = document.getElementById('status-viewer-count-num');
        if (countNum) countNum.textContent = item.viewers.length;
    }


    /* =========================================================================
       §5  WIRE VIEWER BUTTONS
       ========================================================================= */
    function _wireViewerButtons(modal) {
        if (modal._v2BtnsWired) return;
        modal._v2BtnsWired = true;

        /* Close */
        modal.addEventListener('click', function (e) {
            if (e.target.id === 'status-viewer-close' || (e.target.closest && e.target.closest('#status-viewer-close'))) {
                _closeViewer();
            }
        });

        /* Prev */
        _on(modal, '#status-prev-btn', function () {
            _stopProgress();
            var cur = window._currentStatusIdx || 0;
            if (cur > 0) {
                _showStatusItem(window._currentStatusUser, cur - 1);
            } else if ((window._currentStatusUser || 0) > 0) {
                openStatusViewer((window._currentStatusUser || 0) - 1);
            }
        });

        /* Next */
        _on(modal, '#status-next-btn', function () {
            _stopProgress();
            var su2 = (window.userStatuses || [])[window._currentStatusUser];
            var its = su2 ? (su2.items || []) : [];
            var nxt = (window._currentStatusIdx || 0) + 1;
            if (nxt < its.length) {
                _showStatusItem(window._currentStatusUser, nxt);
            } else {
                var nu = (window._currentStatusUser || 0) + 1;
                if (nu < (window.userStatuses || []).length) openStatusViewer(nu);
                else _closeViewer();
            }
        });

        /* Heart */
        _on(modal, '#status-heart-btn', function (e) {
            e.stopPropagation();
            if (_isGuest()) { _notify('Log in to like', 'info'); return; }
            _doLike();
        });

        /* Retweet */
        _on(modal, '#status-retweet-btn-html', function (e) {
            e.stopPropagation();
            if (_isGuest()) { _notify('Log in to retweet', 'info'); return; }
            _doRetweet();
        });

        /* Mute */
        _on(modal, '#status-mute-btn-html', function (e) {
            e.stopPropagation();
            var vid = document.getElementById('status-viewer-video');
            if (!vid) return;
            vid.muted = !vid.muted;
            var icon = document.querySelector('#status-mute-btn-html i');
            if (icon) icon.className = vid.muted ? 'fas fa-volume-mute' : 'fas fa-volume-up';
        });

        /* Viewer count badge → open panel */
        _on(modal, '#status-viewer-count-badge', function (e) {
            e.stopPropagation();
            var panel = document.getElementById('status-viewers-panel');
            if (!panel) return;
            if (panel.classList.contains('open')) {
                panel.classList.remove('open');
            } else {
                _populateViewersPanel();
                panel.classList.add('open');
            }
        });

        /* Close viewers panel */
        _on(modal, '#close-status-viewers-panel', function (e) {
            e.stopPropagation();
            var p = document.getElementById('status-viewers-panel');
            if (p) p.classList.remove('open');
        });

        /* Profile button */
        _on(modal, '#status-view-profile-btn', function (e) {
            e.stopPropagation();
            var uid = modal.dataset.currentUid;
            if (uid) { _closeViewer(); _goProfile(uid); }
        });

        /* Chat button */
        _on(modal, '#status-chat-btn', function (e) {
            e.stopPropagation();
            if (_isGuest()) { _notify('Log in to message', 'info'); return; }
            var uid = modal.dataset.currentUid;
            if (!uid || uid === _us().id) return;
            _closeViewer();
            _openChat(uid);
        });

        /* Reply send */
        _on(modal, '#status-reply-send-btn', function (e) {
            e.stopPropagation();
            if (_isGuest()) { _notify('Log in to reply', 'info'); return; }
            var inp = document.getElementById('status-reply-input');
            var msg = inp ? inp.value.trim() : '';
            if (!msg) return;
            var uid = modal.dataset.currentUid;
            if (uid && uid !== _us().id) _openChat(uid, msg);
            if (inp) inp.value = '';
            _notify('Reply sent!', 'success');
        });

        /* ── Touch swipe gestures ── */
        var _tX = 0, _tY = 0;
        modal.addEventListener('touchstart', function(e) {
            if (e.target.closest('#status-viewers-panel,.status-reply-bar')) return;
            _tX = e.touches[0].clientX;
            _tY = e.touches[0].clientY;
        }, { passive: true });
        modal.addEventListener('touchend', function(e) {
            if (e.target.closest('#status-viewers-panel,.status-reply-bar')) return;
            var dx = e.changedTouches[0].clientX - _tX;
            var dy = e.changedTouches[0].clientY - _tY;
            /* Swipe up → open viewers panel (own status only) */
            if (dy < -60 && Math.abs(dy) > Math.abs(dx)) {
                var badge = document.getElementById('status-viewer-count-badge');
                if (badge && badge.style.display !== 'none') {
                    var panel = document.getElementById('status-viewers-panel');
                    if (panel && !panel.classList.contains('open')) { _populateViewersPanel(); panel.classList.add('open'); }
                }
                return;
            }
            /* Swipe left/right → next/prev item */
            if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
            _stopProgress();
            if (dx < 0) {
                var su2 = (window.userStatuses || [])[window._currentStatusUser];
                var its = su2 ? (su2.items || []) : [];
                var nxt = (window._currentStatusIdx || 0) + 1;
                if (nxt < its.length) { _showStatusItem(window._currentStatusUser, nxt); }
                else { var nu = (window._currentStatusUser || 0) + 1; if (nu < (window.userStatuses || []).length) openStatusViewer(nu); else _closeViewer(); }
            } else {
                var cur = window._currentStatusIdx || 0;
                if (cur > 0) { _showStatusItem(window._currentStatusUser, cur - 1); }
                else if ((window._currentStatusUser || 0) > 0) { openStatusViewer((window._currentStatusUser || 0) - 1); }
            }
        }, { passive: true });

        /* Reply input — pause progress on focus */
        modal.addEventListener('focusin', function(e) {
            if (e.target && e.target.id === 'status-reply-input') {
                if (_progRaf) { cancelAnimationFrame(_progRaf); _progRaf = null; }
                clearTimeout(_advTimer);
            }
        });
        modal.addEventListener('focusout', function(e) {
            if (e.target && e.target.id === 'status-reply-input') {
                var su = (window.userStatuses || [])[window._currentStatusUser];
                if (!su) return;
                var items = (su.items || []).filter(function(i){ return !i.createdAt||(Date.now()-new Date(i.createdAt).getTime()<STATUS_EXPIRY_MS); });
                var curItem = items[window._currentStatusIdx || 0];
                var vid = document.getElementById('status-viewer-video');
                var remainMs = STATUS_IMG_MS;
                if (vid && !vid.paused && isFinite(vid.duration) && isFinite(vid.currentTime)) {
                    var segEnd = (curItem && curItem.endOffset != null) ? curItem.endOffset : vid.duration;
                    remainMs = Math.max(500, (segEnd - vid.currentTime) * 1000);
                }
                _startProgress(items, window._currentStatusIdx || 0, window._currentStatusUser || 0, remainMs);
            }
        });
    }

    function _on(root, selector, handler) {
        root.addEventListener('click', function(e) {
            var el = e.target.closest ? e.target.closest(selector) : null;
            if (!el) return;
            handler(e);
        });
    }

    function _closeViewer() {
        _stopProgress();
        var modal = document.getElementById('status-viewer-modal');
        if (modal) { modal.style.display = 'none'; modal.classList.remove('show'); }
        var vid = document.getElementById('status-viewer-video');
        if (vid) {
            if (vid._segHandler) { vid.removeEventListener('timeupdate', vid._segHandler); vid._segHandler = null; }
            try { vid.pause(); vid.src = ''; vid.load(); } catch(e){}
        }
        var panel = document.getElementById('status-viewers-panel');
        if (panel) panel.classList.remove('open');
        document.body.classList.remove('modal-open');
    }

    function _goProfile(uid) {
        if (typeof window.renderUserProfile === 'function') window.renderUserProfile(uid);
        if (typeof window.navigateTo === 'function') window.navigateTo('profile');
    }

    function _openChat(uid, msg) {
        if (typeof window.navigateTo === 'function') window.navigateTo('messages');
        setTimeout(function () {
            var fn = window.openChatWith || window.openChat;
            if (typeof fn === 'function') fn(uid, msg);
        }, 400);
    }


    /* =========================================================================
       §6  LIKE — bubble heart animation
       ========================================================================= */
    function _doLike() {
        var su = (window.userStatuses || [])[window._currentStatusUser];
        if (!su) return;
        var items = (su.items || []).filter(function(i){ return !i.createdAt||(Date.now()-new Date(i.createdAt).getTime()<STATUS_EXPIRY_MS); });
        var item = items[window._currentStatusIdx];
        if (!item) return;
        if (!item.likedBy) item.likedBy = [];
        var uid = _us().id;
        var idx = item.likedBy.indexOf(uid);
        if (idx > -1) {
            item.likedBy.splice(idx, 1);
            item.likes = Math.max(0, (item.likes || 0) - 1);
        } else {
            item.likedBy.push(uid);
            item.likes = (item.likes || 0) + 1;
        }

        var heartBtn  = document.getElementById('status-heart-btn');
        var likeCount = document.getElementById('status-like-count');
        var nowLiked  = idx === -1;

        if (heartBtn) {
            heartBtn.classList.toggle('liked', nowLiked);
            var hi = heartBtn.querySelector('i');
            if (hi) {
                hi.className  = nowLiked ? 'fas fa-heart' : 'far fa-heart';
                hi.style.color = nowLiked ? '#f87171' : '';
                if (nowLiked) {
                    hi.style.transform = 'scale(1.5)';
                    hi.style.transition = 'transform 0.2s ease';
                    setTimeout(function(){ hi.style.transform = 'scale(1)'; }, 200);
                    _spawnBubbles();
                }
            }
        }
        if (likeCount) likeCount.textContent = item.likes > 0 ? item.likes : '';
        if (typeof window.rewardUserForAction === 'function') window.rewardUserForAction('RECEIVE_LIKE', su.userId);
        _persistItemUpdate(su, item);
    }

    function _spawnBubbles() {
        var modal = document.getElementById('status-viewer-modal');
        if (!modal) return;
        var emojis = ['❤️','💕','💖','💗','❤️'];
        for (var b = 0; b < 8; b++) {
            (function(i) {
                var bbl = document.createElement('div');
                bbl.className = 'heart-bubble';
                bbl.textContent = emojis[i % emojis.length];
                var x = 20 + Math.random() * 60;
                var dur = 0.8 + i * 0.12;
                bbl.style.cssText = 'bottom:70px;left:' + x + '%;font-size:' + (1 + Math.random()*0.9) + 'rem;transition:transform '+dur+'s ease-out,opacity '+dur+'s ease-out;';
                modal.appendChild(bbl);
                requestAnimationFrame(function(){
                    requestAnimationFrame(function(){
                        bbl.style.transform = 'translateY(-' + (90 + Math.random()*100) + 'px) rotate(' + (Math.random()*30-15) + 'deg) scale(0.4)';
                        bbl.style.opacity   = '0';
                    });
                });
                setTimeout(function(){ if (bbl.parentNode) bbl.parentNode.removeChild(bbl); }, (dur * 1000) + 200);
            })(b);
        }
    }


    /* =========================================================================
       §7  RETWEET
       ========================================================================= */
    function _doRetweet() {
        var su = (window.userStatuses || [])[window._currentStatusUser];
        if (!su) return;
        var items = (su.items || []).filter(function(i){ return !i.createdAt||(Date.now()-new Date(i.createdAt).getTime()<STATUS_EXPIRY_MS); });
        var item = items[window._currentStatusIdx];
        if (!item) return;
        if (!item.retweetedBy) item.retweetedBy = [];
        var uid = _us().id;
        var idx = item.retweetedBy.indexOf(uid);
        if (idx > -1) {
            item.retweetedBy.splice(idx, 1);
            item.retweets = Math.max(0, (item.retweets || 0) - 1);
        } else {
            item.retweetedBy.push(uid);
            item.retweets = (item.retweets || 0) + 1;
        }

        var rtBtn   = document.getElementById('status-retweet-btn-html');
        var rtCount = document.getElementById('status-retweet-count');
        var didRt   = idx === -1;
        if (rtBtn) {
            rtBtn.classList.toggle('retweeted', didRt);
            if (didRt) {
                rtBtn.style.transform = 'scale(1.25)';
                rtBtn.style.transition = 'transform 0.2s ease';
                setTimeout(function(){ rtBtn.style.transform = 'scale(1)'; }, 200);
            }
        }
        if (rtCount) rtCount.textContent = item.retweets || 0;
        _notify(didRt ? 'Status retweeted!' : 'Retweet removed', didRt ? 'success' : 'info');
        _persistItemUpdate(su, item);
    }


    /* =========================================================================
       §8  VIEWERS PANEL
       ========================================================================= */
    function _populateViewersPanel() {
        var list = document.getElementById('status-viewers-list');
        if (!list) return;
        var su = (window.userStatuses || [])[window._currentStatusUser];
        if (!su) return;
        var items = (su.items || []).filter(function(i){ return !i.createdAt||(Date.now()-new Date(i.createdAt).getTime()<STATUS_EXPIRY_MS); });
        var item = items[window._currentStatusIdx];
        if (!item || !item.viewers || !item.viewers.length) {
            list.innerHTML = '<div class="svp-empty"><i class="fas fa-eye-slash" style="margin-right:6px;"></i>No viewers yet</div>';
            return;
        }

        var html = '';
        item.viewers.forEach(function (v) {
            var uid      = (v && v.uid) ? v.uid : String(v);
            var viewedAt = (v && v.time) ? _timeAgo(v.time) : '';
            var u        = _lookupUser(uid);
            var name     = _esc(u.name || uid);
            var avatar   = _esc(u.avatar || '');
            var fallback = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.name || 'U') + '&background=1B2B8B&color=fff&size=38';
            var isSelf   = uid === (_us().id || '');

            html += '<div class="viewer-row" data-uid="' + _esc(uid) + '">'
                + '<img class="viewer-row-avatar" src="' + (avatar || fallback) + '" data-uid="' + _esc(uid) + '" '
                + 'onerror="this.src=\'' + fallback + '\'" alt="' + name + '">'
                + '<div class="viewer-row-info">'
                + '<div class="viewer-row-name">' + name + '</div>'
                + (viewedAt ? '<div class="viewer-row-time">' + viewedAt + '</div>' : '')
                + '</div>'
                + (!isSelf ? '<button class="viewer-chat-btn" data-chat-uid="' + _esc(uid) + '"><i class="fas fa-comment"></i> Message</button>' : '')
                + '</div>';
        });

        list.innerHTML = html;

        /* Remove old listener to avoid duplicates */
        var newList = list.cloneNode(false);
        newList.innerHTML = list.innerHTML;
        list.parentNode.replaceChild(newList, list);

        newList.addEventListener('click', function (e) {
            var chatBtn = e.target.closest('[data-chat-uid]');
            if (chatBtn) {
                e.stopPropagation();
                if (_isGuest()) { _notify('Log in to message', 'info'); return; }
                var tuid = chatBtn.dataset.chatUid;
                var panel = document.getElementById('status-viewers-panel');
                if (panel) panel.classList.remove('open');
                _closeViewer();
                _openChat(tuid);
                return;
            }
            var row = e.target.closest('.viewer-row');
            if (row && row.dataset.uid) {
                _closeViewer();
                _goProfile(row.dataset.uid);
            }
        });
    }

    function _lookupUser(uid) {
        var mu = window.mockUsers && window.mockUsers[uid];
        if (mu) return { name: mu.fullName || mu.username || uid, avatar: mu.avatar || '' };
        var found = (window.userStatuses || []).find(function(s){ return s.userId === uid; });
        if (found) return { name: found.name || uid, avatar: found.avatar || '' };
        return { name: uid, avatar: '' };
    }


    /* =========================================================================
       §9  GLOBAL CLICK DELEGATE
       ========================================================================= */
    document.addEventListener('click', function (e) {
        var t = e.target;

        if (t.closest && (t.closest('#add-my-status-btn') || t.id === 'add-my-status-btn')) {
            e.preventDefault();
            if (_isGuest()) { if (typeof window.openAuthModal === 'function') window.openAuthModal('login'); return; }
            var my = (window.userStatuses || []).find(function(s){ return s.userId === _us().id; });
            if (my && my.items && my.items.length > 0) {
                var myIdx = (window.userStatuses || []).indexOf(my);
                openStatusViewer(myIdx >= 0 ? myIdx : 0);
            } else {
                var cm = document.getElementById('create-status-modal');
                if (cm) { cm.style.display = 'flex'; cm.classList.add('show'); document.body.classList.add('modal-open'); }
                setTimeout(_wireCreateModal, 150);
            }
            return;
        }

        var si = t.closest && t.closest('.status-item');
        if (si && si.dataset.statusIdx != null && si.id !== 'add-my-status-btn') {
            e.preventDefault();
            openStatusViewer(parseInt(si.dataset.statusIdx, 10));
            return;
        }

        if (t.id === 'cancel-status-btn') {
            var csm = document.getElementById('create-status-modal');
            if (csm) { csm.style.display = 'none'; csm.classList.remove('show'); }
            document.body.classList.remove('modal-open');
            return;
        }

        if (t.closest && (t.closest('label[for="status-file-input"]') || t.closest('.status-upload-label'))) {
            var inp = document.getElementById('status-file-input');
            if (inp && t.tagName !== 'INPUT') { e.preventDefault(); inp.click(); }
            return;
        }
    });


    /* =========================================================================
       §10  CREATE STATUS MODAL
       ========================================================================= */
    function _wireCreateModal() {
        var modal = document.getElementById('create-status-modal');
        if (!modal || modal._v2CreateWired) return;
        modal._v2CreateWired = true;

        var fileInp = document.getElementById('status-file-input');
        if (!fileInp) return;

        var cancelBtn = document.getElementById('cancel-status-btn');
        if (cancelBtn && !cancelBtn._v2CancelWired) {
            cancelBtn._v2CancelWired = true;
            cancelBtn.addEventListener('click', function () {
                modal.style.display = 'none'; modal.classList.remove('show');
                document.body.classList.remove('modal-open');
            });
        }

        /* File preview — Facebook/WhatsApp style */
        fileInp.addEventListener('change', function () {
            var preview = document.getElementById('status-file-preview');
            if (!preview) return;
            preview.innerHTML = '';
            var files = Array.from(fileInp.files || []);
            if (!files.length) { preview.style.display = 'none'; return; }

            preview.style.display = 'block';
            var first  = files[0];
            var isVid  = first.type.startsWith('video/');
            var blobUrl = URL.createObjectURL(first);

            var mediaEl = document.createElement(isVid ? 'video' : 'img');
            mediaEl.src = blobUrl;
            mediaEl.style.cssText = 'width:100%;max-height:360px;object-fit:cover;display:block;background:#000;';

            if (isVid) {
                mediaEl.muted       = true;
                mediaEl.autoplay    = false;
                mediaEl.controls    = true;
                mediaEl.playsInline = true;
                mediaEl.preload     = 'metadata';

                mediaEl.addEventListener('loadedmetadata', function () {
                    try { mediaEl.currentTime = 0.1; } catch(ex){}
                    var dur = mediaEl.duration;
                    var durBadge = document.createElement('div');
                    durBadge.className = 'sp-duration-badge';
                    durBadge.textContent = _formatDuration(dur);
                    preview.appendChild(durBadge);

                    if (dur > STATUS_MAX_S) {
                        var segs = Math.ceil(dur / STATUS_MAX_S);
                        var splitNotice = document.createElement('div');
                        splitNotice.className = 'sp-split-notice';
                        splitNotice.innerHTML = '<i class="fas fa-cut"></i> Will split into ' + segs + ' parts';
                        preview.appendChild(splitNotice);
                    }
                });
                mediaEl.addEventListener('loadeddata', function () {
                    try { mediaEl.currentTime = 0.1; } catch(ex){}
                });
            } else {
                mediaEl.addEventListener('load', function(){ URL.revokeObjectURL(blobUrl); });
            }

            preview.insertBefore(mediaEl, preview.firstChild);

            var rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'sp-remove-btn';
            rm.innerHTML = '<i class="fas fa-times"></i>';
            rm.title = 'Remove';
            rm.addEventListener('click', function(e2) {
                e2.preventDefault(); e2.stopPropagation();
                fileInp.value = '';
                preview.innerHTML = '';
                preview.style.display = 'none';
                try { URL.revokeObjectURL(blobUrl); } catch(ex){}
            });
            preview.appendChild(rm);

            if (files.length > 1) {
                var cb = document.createElement('div');
                cb.className = 'sp-count-badge';
                cb.textContent = '+' + (files.length - 1) + ' more';
                preview.appendChild(cb);
            }
        });

        /* Color picker */
        var colorGrid    = document.getElementById('status-color-grid');
        var colorPreview = document.getElementById('status-selected-color-preview');
        var selectedBg   = 'linear-gradient(135deg,#0A0E27,#1B2B8B)';
        var bgOptions    = [
            'linear-gradient(135deg,#0A0E27,#1B2B8B)',
            'linear-gradient(135deg,#7F1D1D,#EF4444)',
            'linear-gradient(135deg,#064E3B,#10B981)',
            'linear-gradient(135deg,#1E1B4B,#6D28D9)',
            'linear-gradient(135deg,#0C4A6E,#38BDF8)',
            'linear-gradient(135deg,#78350F,#F59E0B)',
            'linear-gradient(135deg,#831843,#EC4899)',
            'linear-gradient(135deg,#1A1A2E,#E94560)',
            'linear-gradient(135deg,#134E4A,#5EEAD4)',
            'linear-gradient(135deg,#1F2937,#6EE7B7)',
        ];

        if (colorGrid && !colorGrid._v2ColorWired) {
            colorGrid._v2ColorWired = true;
            bgOptions.forEach(function(bg) {
                var swatch = document.createElement('div');
                swatch.style.cssText = 'height:36px;border-radius:8px;cursor:pointer;background:' + bg + ';border:2px solid transparent;transition:border 0.15s;';
                swatch.addEventListener('click', function() {
                    selectedBg = bg;
                    if (colorPreview) colorPreview.style.background = bg;
                    colorGrid.querySelectorAll('div').forEach(function(s){ s.style.border = '2px solid transparent'; });
                    swatch.style.border = '2px solid white';
                });
                colorGrid.appendChild(swatch);
            });
        }

        /* Submit */
        var submitBtn = document.getElementById('post-status-btn');
        if (submitBtn && !submitBtn._v2SubmitWired) {
            submitBtn._v2SubmitWired = true;
            submitBtn.addEventListener('click', async function(e) {
                e.preventDefault();
                if (_isGuest()) { _notify('Please log in to post a status.', 'info'); return; }

                var textInput = document.getElementById('status-text-input');
                var txt       = textInput ? textInput.value.trim() : '';
                var freshInp  = document.getElementById('status-file-input');
                var files     = freshInp ? Array.from(freshInp.files || []) : [];

                if (!txt && !files.length) { _notify('Add text or media to post a status.', 'warning'); return; }

                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Posting…';

                try {
                    var items = await _buildStatusItems(files, txt, selectedBg);
                    if (!items.length) { _notify('Nothing to post.', 'warning'); submitBtn.disabled = false; submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i>&nbsp;Post Status'; return; }

                    var us    = _us();
                    var doc   = {
                        userId: us.id,
                        name:   us.fullName || us.username || 'User',
                        avatar: us.avatar || '',
                        items:  items,
                        viewed: false,
                        createdAt: new Date().toISOString()
                    };
                    var docId = 'status-' + us.id;

                    if (window.fbDb) {
                        try { await window.fbDb.collection('statuses').doc(docId).set(doc); }
                        catch(ferr){ console.warn('[Status] Firestore:', ferr.message); }
                    }

                    if (!window.userStatuses) window.userStatuses = [];
                    var ei = window.userStatuses.findIndex(function(s){ return s.userId === us.id; });
                    doc.docId = docId;
                    if (ei > -1) window.userStatuses[ei] = doc; else window.userStatuses.unshift(doc);

                    renderStatusBar();
                    _notify('✅ Status posted!', 'success');

                    modal.style.display = 'none'; modal.classList.remove('show');
                    document.body.classList.remove('modal-open');
                    if (textInput) textInput.value = '';
                    if (freshInp)  freshInp.value   = '';
                    var prev = document.getElementById('status-file-preview');
                    if (prev) { prev.innerHTML = ''; prev.style.display = 'none'; }
                    modal._v2CreateWired = false;

                } catch(err) {
                    console.error('[Status post]', err);
                    _notify('Failed to post: ' + (err.message || 'Try again'), 'error');
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i>&nbsp;Post Status';
                }
            });
        }
    }

    async function _buildStatusItems(files, txt, bg) {
        var items = [];

        if (txt && !files.length) {
            items.push(_mkItem('text', null, txt, bg));
            return items;
        }

        for (var i = 0; i < files.length; i++) {
            var f     = files[i];
            var isVid = f.type.startsWith('video/');

            if (isVid) {
                var dur = await _getVideoDuration(f);
                _notify('Uploading video…', 'info');
                var url = await _upload(f);
                if (!url) { _notify('Video upload failed, skipped.', 'error'); continue; }

                if (dur > STATUS_MAX_S) {
                    var segCount = Math.ceil(dur / STATUS_MAX_S);
                    _notify('Video is ' + _formatDuration(dur) + ' — splitting into ' + segCount + ' segments.', 'info');
                    for (var s = 0; s < segCount; s++) {
                        items.push(_mkItem('video', url, txt, bg, {
                            startOffset: s * STATUS_MAX_S,
                            endOffset:   Math.min((s + 1) * STATUS_MAX_S, dur)
                        }));
                    }
                } else {
                    items.push(_mkItem('video', url, txt, bg));
                }
            } else {
                _notify('Uploading image…', 'info');
                var iurl = await _upload(f);
                if (!iurl) { _notify('Image upload failed, skipped.', 'error'); continue; }
                items.push(_mkItem('image', iurl, txt, bg));
            }
        }
        return items;
    }

    function _mkItem(type, url, content, bg, extra) {
        var it = {
            id: 'si-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
            type: type, url: url || '', content: content || '', bg: bg || '',
            createdAt: new Date().toISOString(),
            likes: 0, retweets: 0, likedBy: [], retweetedBy: [], viewers: []
        };
        if (extra) Object.assign(it, extra);
        return it;
    }

    async function _upload(file) {
        try {
            if (typeof window.uploadToCloudinary === 'function') return await window.uploadToCloudinary(file, null);
            if (typeof window.uploadMediaFilesToCloudinary === 'function') {
                var urls = await window.uploadMediaFilesToCloudinary([file]);
                return urls && urls[0] ? urls[0] : '';
            }
        } catch(e){ console.warn('[Status] upload error:', e.message); }
        return '';
    }

    function _getVideoDuration(file) {
        return new Promise(function(res) {
            var v = document.createElement('video');
            v.preload = 'metadata';
            v.onloadedmetadata = function(){ res(isFinite(v.duration) ? v.duration : 0); try { URL.revokeObjectURL(v.src); } catch(e){} };
            v.onerror = function(){ res(0); };
            v.src = URL.createObjectURL(file);
        });
    }

    function _formatDuration(s) {
        if (!isFinite(s) || s <= 0) return '';
        var m   = Math.floor(s / 60);
        var sec = Math.floor(s % 60);
        return m + ':' + (sec < 10 ? '0' : '') + sec;
    }


    /* =========================================================================
       §11  FIRESTORE PERSISTENCE
       ========================================================================= */
    function _persistItemUpdate(su, item) {
        var docId = su.docId || ('status-' + su.userId);
        if (!window.fbDb) return;
        try {
            window.fbDb.collection('statuses').doc(docId)
                .set({ items: su.items }, { merge: true })
                .catch(function(e){ console.warn('[Status] persist:', e.message); });
        } catch(e){}
    }


    /* =========================================================================
       §12  24-HOUR EXPIRY PURGE
       ========================================================================= */
    function _purge() {
        if (!window.userStatuses) return;
        window.userStatuses = window.userStatuses.filter(function(su) {
            if (!su || !su.items) return false;
            su.items = su.items.filter(function(it){
                if (!it.createdAt) return true;
                return (Date.now() - new Date(it.createdAt).getTime()) < STATUS_EXPIRY_MS;
            });
            if (!su.items.length) {
                if (window.fbDb && su.docId) { try { window.fbDb.collection('statuses').doc(su.docId).delete(); } catch(e){} }
                return false;
            }
            return true;
        });
        renderStatusBar();
    }


    /* =========================================================================
       §13  BOOTSTRAP
       ========================================================================= */
    document.addEventListener('empyrean-init-done', function () {
        if (!window.userStatuses) window.userStatuses = [];
        _purge();
        setTimeout(renderStatusBar, 400);
        setTimeout(_wireCreateModal, 700);
    });

    document.addEventListener('empyrean-user-ready', function () {
        _purge();
        setTimeout(renderStatusBar, 200);
    });

    document.addEventListener('click', function(e) {
        if (e.target.closest && (
            e.target.closest('#add-my-status-btn') ||
            e.target.closest('[data-modal="create-status-modal"]')
        )) { setTimeout(_wireCreateModal, 200); }
    });

    setInterval(_purge, 5 * 60 * 1000);

    if (document.readyState !== 'loading') {
        if (!window.userStatuses) window.userStatuses = [];
        setTimeout(renderStatusBar, 800);
        setTimeout(_wireCreateModal, 1000);
    }

    console.log('[EmpStatus v2] ✅ All 8 features loaded: viewers panel, direct chat, retweet, bubble-like, profile-nav, 3min-split, video-preview, auto-wire.');

})();