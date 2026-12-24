// The styles of every scene. Colours come from the --factory-* variables of the host, see docs/api.md.
export const css = `
.hsf{--ink:var(--factory-ink,CanvasText);--muted:var(--factory-muted,color-mix(in srgb,CanvasText 74%,transparent));--bg:var(--factory-bg,Canvas);--panel:var(--factory-panel,color-mix(in srgb,CanvasText 4%,transparent));--line:var(--factory-line,color-mix(in srgb,CanvasText 16%,transparent));--line-strong:var(--factory-line-strong,color-mix(in srgb,CanvasText 26%,transparent))}
.hsf{--amber:var(--factory-accent,light-dark(#a8540a,#ff9d5c));--ok:var(--factory-ok,light-dark(#2a7d4f,#3ddc97));--yellow:var(--factory-yellow,light-dark(#a67c00,#f2c84b));--green:var(--factory-green,var(--ok));--blue:var(--factory-blue,light-dark(#2f6fc4,#5b9dff));--purple:var(--factory-purple,light-dark(#7a4fc9,#b38cff))}
.hsf{--r-chip:var(--factory-radius-chip,2px);--r-control:var(--factory-radius-control,3px);--font:var(--factory-font,system-ui,sans-serif);--mono:var(--factory-mono,ui-monospace,monospace);position:relative;color:var(--ink);font:14px/1.5 var(--font)}
.hsf *{box-sizing:border-box;min-width:0}
.hsf button{font:inherit;cursor:pointer}
.hsf h3{font-family:var(--font);font-weight:600;line-height:1.15}
.hsf :focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.hsf .ico{width:16px;height:16px;flex:none}
.hsf .house-note{margin:4px 0 0;color:var(--muted);font-size:13px}
.hsf .house-retry{min-height:44px;border:0;background:none;padding:0 4px;color:var(--ink);text-decoration:underline}
.hsf .project-logo{display:inline-flex;flex:none;overflow:hidden;border-radius:var(--r-chip);background:var(--panel)}
.hsf .project-logo img,.hsf .project-logo svg{width:100%;height:100%;object-fit:contain}
.hsf .logo-initials{font:bold 12px var(--font);fill:var(--ink);stroke:var(--bg);stroke-width:3px;paint-order:stroke}
.hsf .house .plan-desk.off .desk-top,.hsf .house .plan-desk.off .desk-side{fill:color-mix(in srgb,var(--ink) 9%,var(--bg))}
.hsf .house .plan-desk.off .desk-top{stroke:color-mix(in srgb,var(--ink) 26%,var(--bg));stroke-width:1}
.hsf .house .plan-desk.off .desk-screen{fill:var(--bg);stroke:color-mix(in srgb,var(--ink) 34%,var(--bg))}
.hsf .desk-cross{stroke:color-mix(in srgb,var(--ink) 34%,var(--bg));stroke-width:1;fill:none}
.hsf .bot-closes{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);width:max-content;max-width:88px;padding:0 4px;background:var(--bg);border:1px dashed var(--amber);border-radius:var(--r-chip);color:var(--ink);font-size:12px;line-height:14px;text-align:center}
.hsf .house{position:relative;width:100%;margin:10px 0 8px;overflow:hidden;border-radius:var(--r-control)}
.hsf .house.big{margin:0}
.hsf .house-plan{position:absolute;left:0;top:0;display:block}
.hsf .plan-ground{fill:color-mix(in srgb,var(--ok) 9%,var(--bg))}
.hsf .dot-ground{fill:color-mix(in srgb,var(--ok) 20%,transparent)}
.hsf .plan-floor{fill:color-mix(in srgb,var(--ink) 4%,var(--bg))}
.hsf .floor-line{stroke:var(--line);stroke-width:1;fill:none}
.hsf .plan-hall{fill:color-mix(in srgb,var(--ink) 9%,var(--bg))}
.hsf .dot-hall{fill:color-mix(in srgb,var(--ink) 9%,transparent)}
.hsf .plan-yours{fill:color-mix(in srgb,var(--amber) 20%,transparent)}
.hsf .plan-wall{stroke:color-mix(in srgb,var(--ink) 62%,var(--bg));stroke-width:4;stroke-linecap:square}
.hsf .plan-mat{fill:var(--muted)}
.hsf .plan-mat.out{fill:var(--ok)}
.hsf .desk-top,.hsf .plan-seat{fill:color-mix(in srgb,var(--yellow) 46%,var(--bg))}
.hsf .desk-side{fill:color-mix(in srgb,var(--yellow) 26%,var(--bg))}
.hsf .desk-screen{fill:color-mix(in srgb,var(--muted) 55%,var(--bg));stroke:color-mix(in srgb,var(--ink) 45%,var(--bg));stroke-width:1}
.hsf .on .desk-screen{fill:black;stroke:color-mix(in srgb,var(--amber) 60%,var(--ink))}
.hsf .on.act-idle .desk-screen{fill:color-mix(in srgb,var(--muted) 55%,var(--bg));stroke:var(--line-strong)}
.hsf .desk-chair{fill:color-mix(in srgb,var(--ink) 28%,var(--bg))}
.hsf .plan-desk:not(.on) .desk-top{fill:color-mix(in srgb,var(--yellow) 26%,var(--bg))}
.hsf .plan-desk:not(.on) .desk-side{fill:color-mix(in srgb,var(--yellow) 16%,var(--bg))}
.hsf .plan-desk:not(.on) .desk-screen{fill:color-mix(in srgb,var(--muted) 30%,var(--bg));stroke:none}
.hsf .plan-desk:not(.on) .desk-chair{fill:color-mix(in srgb,var(--ink) 16%,var(--bg))}
.hsf .plan-desk.over .desk-top{stroke:var(--amber);stroke-dasharray:3 2}
.hsf .house-label{position:absolute;z-index:3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;font-weight:600;letter-spacing:-.02em;color:var(--ink);pointer-events:none}
.hsf .house-label b{pointer-events:auto}
.hsf .house-label.label-exit{color:var(--muted)}
.hsf .house.big .house-label{font-size:14px;line-height:18px}
.hsf .house .house-bot:is(button,span),.hsf .house .house-leaver{position:absolute;z-index:2;box-sizing:border-box;min-width:0 !important;min-height:0 !important;padding:0;border:0;border-radius:var(--r-chip);background:none;transform:translate(-50%,-50%);cursor:pointer;overflow:visible}
.hsf .house button.house-bot:hover,.hsf .house button.house-bot:focus-visible{z-index:5;background:color-mix(in srgb,var(--ink) 14%,transparent)}
.hsf .house .house-bot.moving{z-index:4}
.hsf .bot-art,.hsf .bot-art svg{display:block;width:100%;height:100%;overflow:visible}
.hsf .bot-letters{font-family:var(--mono);font-weight:800;fill:var(--ink)}
.hsf .bot-name{position:absolute;left:50%;top:100%;transform:translateX(-50%);max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;color:var(--ink)}
.hsf .bot-sign{position:absolute;right:-5px;top:-5px;min-width:14px;height:14px;padding:0 2px;box-sizing:border-box;border:1px solid var(--line-strong);border-radius:var(--r-chip);background:var(--bg);color:var(--ink);font:800 12px/11px var(--mono);text-align:center;font-style:normal}
.hsf .bot-sign.mine{background:var(--amber);border-color:var(--amber);color:var(--bg);--house-dur:2.4s;animation:hsf-bot-call 2.4s ease-in-out var(--delay) infinite}
.hsf .bot-sign.z{border:0;background:none;color:var(--ink);--house-dur:3.6s;animation:hsf-bot-z 3.6s ease-in-out var(--delay) infinite}
.hsf .bot-sign.dots{display:flex;align-items:center;gap:1px;padding:0 2px}
.hsf .bot-sign.dots b{width:2px;height:2px;background:var(--ink);--house-dur:1.6s;animation:hsf-s-blink 1.6s steps(2,jump-none) infinite}
.hsf .bot-sign.dots b:nth-child(2){animation-delay:.3s}
.hsf .bot-sign.dots b:nth-child(3){animation-delay:.6s}
.hsf .bot-waves{position:absolute;left:50%;top:0}
.hsf .bot-waves b{position:absolute;left:-7px;top:-9px;width:14px;height:14px;box-sizing:border-box;border:2px solid var(--amber);border-radius:50%;clip-path:inset(0 0 50% 0);--house-dur:2s;animation:hsf-bot-wave 2s linear infinite}
.hsf .bot-waves b+b{animation-delay:-1s}
.hsf .bot-parcel{display:none}
.hsf .delivered .bot-parcel{display:block;position:absolute;left:26%;top:58%;width:48%;height:34%;border:1px solid color-mix(in srgb,var(--yellow) 40%,black);background:linear-gradient(90deg,transparent 42%,white 42% 58%,transparent 58%),color-mix(in srgb,var(--yellow) 80%,white)}
.hsf .house-bot :is(.b-head,.b-arm,.b-eyes,.b-body,.b-hub){transform-box:fill-box;transform-origin:center}
.hsf .house-bot .b-arm{transform-origin:50% 0}
.hsf .is-work .b-head,.hsf .is-ready .b-head{--house-dur:2.8s;animation:hsf-bot-breathe 2.8s steps(2,jump-none) var(--delay) infinite}
.hsf .is-ready .b-eyes,.hsf .is-mine .b-eyes{--house-dur:5s;animation:hsf-bot-look 5s steps(1) var(--delay) infinite}
.hsf .act-write .b-arm{--house-dur:.5s;animation:hsf-bot-type .5s steps(2,jump-none) var(--delay) infinite alternate}
.hsf .act-write .b-right{animation-direction:alternate-reverse}
.hsf .act-run .b-right{--house-dur:.8s;animation:hsf-bot-type .8s steps(2,jump-none) var(--delay) infinite alternate}
.hsf .act-read .b-head{--house-dur:3s;animation:hsf-bot-scan 3s ease-in-out var(--delay) infinite}
.hsf .act-browse .b-right{--house-dur:2.2s;animation:hsf-bot-mouse 2.2s ease-in-out var(--delay) infinite}
.hsf .act-browse .b-eyes{--house-dur:3s;animation:hsf-bot-look 3s steps(1) var(--delay) infinite}
.hsf .act-think .b-head{--house-dur:4s;animation:hsf-bot-tilt 4s ease-in-out var(--delay) infinite}
.hsf .act-idle .b-head,.hsf .is-scheduled .b-head{animation:none;transform:translateY(8%) rotate(7deg)}
.hsf .act-idle .b-eyes,.hsf .is-scheduled .b-eyes{transform:scaleY(.3)}
.hsf .is-scheduled .bot-art{filter:saturate(.45)}
.hsf .is-mine .b-right{--house-dur:2.4s;animation:hsf-bot-raise 2.4s ease-in-out var(--delay) infinite}
.hsf .is-blocked .b-head{--house-dur:6s;animation:hsf-bot-tilt 6s ease-in-out var(--delay) infinite}
.hsf .moving .bot-art{--house-dur:.36s;animation:hsf-bot-roll .36s steps(2,jump-none) infinite}
.hsf .moving .b-hub{--house-dur:.3s;animation:hsf-bot-spin .3s steps(4) infinite}
.hsf .moving .bot-sign,.hsf .moving .bot-waves{display:none}
.hsf .s-line{transform-box:fill-box;transform-origin:left;--house-dur:2.4s;animation:hsf-s-grow 2.4s steps(6) infinite}
.hsf .s-scroll{--house-dur:2s;animation:hsf-s-scroll 2s steps(5) infinite}
.hsf .s-scroll .s-line{animation:none}
.hsf .s-read{--house-dur:3s;animation:hsf-s-read 3s steps(4) infinite}
.hsf .s-globe{transform-box:fill-box;transform-origin:center;--house-dur:2.4s;animation:hsf-s-globe 2.4s steps(6) infinite alternate}
.hsf .s-blink{--house-dur:1.6s;animation:hsf-s-blink 1.6s steps(2,jump-none) infinite}
.hsf .house-confetti{position:absolute;z-index:4;pointer-events:none}
.hsf .house-confetti i{position:absolute;width:4px;height:4px;opacity:0;--house-dur:1.3s;--house-loop:1;animation:hsf-house-pop 1.3s cubic-bezier(.2,.7,.4,1) 2.7s}
.hsf .house.tight .bot-name{max-width:68px}
.hsf .house .house-more:is(button,span){position:absolute;z-index:2;transform:translate(-50%,-50%);min-width:0 !important;min-height:0 !important;padding:0;border:1px dashed var(--line-strong);border-radius:var(--r-chip);background:var(--bg);color:var(--ink);font:700 12px var(--mono);cursor:pointer}
.hsf .forge{margin:10px 0 8px;min-width:0}
.hsf .forge.big{margin:0}
.hsf .forge-stage{position:relative;margin:0 auto;overflow:hidden;border-radius:var(--r-control);color:#f4f2ff}
.hsf .forge-stage canvas{display:block;width:100%;height:100%}
.hsf .forge.big .forge-stage canvas{image-rendering:pixelated}
.hsf .forge-label{position:absolute;z-index:4;display:flex;align-items:center;gap:5px;padding:0 5px;border-radius:var(--r-chip);background:rgb(11 9 24/.86);font-size:12px;line-height:18px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;pointer-events:none}
.hsf .forge.slim .forge-label{gap:4px;padding:0 3px;letter-spacing:-.04em}
.hsf .forge-label>span{overflow:hidden;text-overflow:ellipsis}
.hsf .forge-label b{pointer-events:auto}
.hsf .forge-label.calls{background:#ffc53d;color:#140f22}
.hsf .forge-label.calls .forge-swatch{background:#140f22!important}
.hsf .label-exit b{color:#3ddc97}
.hsf .forge.twice .forge-label{font-size:14px;line-height:22px}
.hsf .forge-swatch{flex:none;display:inline-block;width:8px;height:8px}
.hsf .forge-off{position:absolute;width:1px;height:1px}
.hsf .forge-stage .forge-bot:is(button,span){position:absolute;z-index:2;box-sizing:border-box;min-width:0 !important;min-height:0 !important;margin:0;padding:0;border:0;border-radius:var(--r-chip);background:transparent;box-shadow:none;transform:translate(-50%,-100%);cursor:pointer}
.hsf .forge-stage span.forge-bot{cursor:default}
.hsf .forge-stage :is(.forge-bot,.forge-logo):not([style*=left]){visibility:hidden}
.hsf .forge-stage button.forge-bot:hover,.hsf .forge-stage button.forge-bot:focus-visible{background:rgb(255 255 255/.12)}
.hsf .forge-stage button:focus-visible{outline:2px solid white;outline-offset:0}
.hsf .forge-stage .forge-bot:is(button,span).closes{outline:1px dashed #ffc53d;outline-offset:-1px}
.hsf .forge-logos{display:contents}
.hsf .forge-logo[data-walks]{opacity:0;pointer-events:none}
.hsf .forge-stage button.forge-logo{position:absolute;z-index:3;display:flex;align-items:center;box-sizing:border-box;height:20px;min-width:0 !important;min-height:0 !important;margin:0;padding:0;border:2px solid;border-radius:var(--r-chip);background:#0b0918;color:#f4f2ff;font-size:12px;line-height:16px;font-weight:600;transform:translateX(-50%);cursor:pointer}
.hsf .forge-stage button.forge-logo.beside{height:17px;border-width:1.5px;transform:translate(-50%,-100%)}
.hsf .forge.kitchen.slim .forge-stage button.forge-logo.beside{height:14px;border-width:1px}
.hsf .forge-logo::after{content:'';position:absolute;inset:-5px}
.hsf .forge-logo .project-logo{height:100%;aspect-ratio:1;border-radius:0}
.hsf .forge-name{overflow:hidden;padding:0 5px;text-overflow:ellipsis;white-space:nowrap}
.hsf .forge.big button.forge-logo{height:24px}
.hsf .forge.twice button.forge-logo{height:30px;font-size:14px}
.hsf .forge.big .forge-logo::after{inset:-9px}
.hsf .forge-stage button.forge-logo:hover,.hsf .forge-stage button.forge-logo:focus-visible{z-index:5}
.hsf .forge-logo.off{filter:grayscale(1) brightness(.4)}
.hsf .forge .logo-initials{font-size:17px}
.hsf .forge-stage .forge-more{position:absolute;z-index:3;transform:translate(-50%,-50%);min-width:0 !important;min-height:0 !important;margin:0;padding:0 6px;border:1px dashed rgb(255 255 255/.6);border-radius:var(--r-chip);background:rgb(11 9 24/.86);color:white;font:700 12px/16px var(--mono);white-space:nowrap}
.hsf .forge.kitchen .forge-more:is(.more-mine,.more-blocked){padding:0 3px}
.hsf .forge-stage button.forge-more::after{content:'';position:absolute;inset:-4px}
.hsf .forge-status{position:absolute;top:2px;z-index:6;max-width:96%}
.hsf .forge-status.down{top:auto;bottom:2px;left:2px}
.hsf .forge-status-text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hsf .forge-stage button.forge-picked{display:flex;align-items:center;gap:8px;max-width:100%;min-height:44px;padding:2px 10px;border:1px solid rgb(255 255 255/.4);border-radius:var(--r-chip);background:rgb(11 9 24/.94);color:white;font-size:13px;cursor:pointer}
.hsf .forge-picked b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hsf .forge-picked span{display:inline-flex;align-items:center;gap:4px;flex:none}
.hsf .shop{--red:var(--factory-red,light-dark(#b3261a,#ff6f61));--floor:color-mix(in srgb,var(--ink) 4%,var(--bg))}
.hsf .shop-later{fill:color-mix(in srgb,var(--ink) 8%,var(--bg))}
.hsf .shop-yours{fill:color-mix(in srgb,var(--yellow) 26%,var(--bg))}
.hsf .shop-stuck{fill:color-mix(in srgb,var(--red) 22%,var(--bg))}
.hsf .shop-wall{fill:none;stroke:color-mix(in srgb,var(--ink) 58%,var(--bg));stroke-width:2}
.hsf .shop-belt{fill:none;stroke:color-mix(in srgb,var(--ink) 28%,var(--bg));stroke-width:8;stroke-dasharray:2 12;--house-dur:.7s;animation:hsf-w-belt .7s linear infinite}
.hsf .shop .plan-desk .desk-screen{stroke-width:2;transform-box:fill-box}
.hsf .shop .on:not(.act-idle) .desk-screen{fill:#05070a;stroke:color-mix(in srgb,var(--yellow) 45%,white)}
.hsf .shop .on.act-idle .desk-screen{fill:#05070a}
.hsf .shop .on.hot .desk-screen{stroke:#ff5a4a}
.hsf .shop .on .desk-screen+svg{--amber:#ffd257;--muted:#9fb4c4}
.hsf .shop-screen{--house-dur:.5s;--house-loop:1;animation:hsf-w-land .5s steps(4) 1}
.hsf .shop-screen>svg{--house-loop:infinite}
.hsf .shop .house-label{z-index:6;font-size:11.5px;line-height:14px;text-shadow:0 0 3px var(--bg),0 0 3px var(--bg)}
.hsf .shop.big .house-label{font-size:14px;line-height:20px}
.hsf .shop.big.tight .house-label{font-size:12px}
.hsf .shop .label-exit{color:var(--ink)}
.hsf .shop .label-exit b{color:var(--ok);display:block;font-size:15px;line-height:18px;text-align:center}
.hsf .shop.big .bot-name{max-width:70px;line-height:15px}
.hsf .shop-name{position:absolute;z-index:6;transform:translateX(-50%);overflow:hidden;padding:0 1px;background:var(--floor);color:var(--ink);font-size:11.5px;font-weight:700;letter-spacing:-.02em;line-height:12px;white-space:nowrap;text-align:center;text-overflow:ellipsis;pointer-events:none}
.hsf .shop.tight .shop-name{font-size:11px;line-height:11px}
.hsf .shop.big .shop-name{font-size:13px;line-height:16px}
.hsf .shop-name span{display:block;overflow:hidden;font-size:12px;font-weight:400;text-overflow:ellipsis}
.hsf .shop-name.free{color:var(--muted);font-weight:500}
.hsf .shop .bot-sign{left:3px;right:auto;top:0}
.hsf .shop .bot-sign.mine{background:color-mix(in srgb,var(--yellow) 40%,#ffc53d);border-color:#0b0e13;color:#0b0e13}
.hsf .shop .moving .w-bar{display:none}
.hsf .w-robot{display:block;width:100%;height:100%;overflow:visible;--c:var(--own);--ink:#0b0e13;--iron:#66727e;--sun:#ffc53d;--eye:#fff;--l:color-mix(in srgb,var(--c) 58%,white);--s:color-mix(in srgb,var(--c) 70%,white);--a:color-mix(in srgb,var(--c) 66%,black);--d:color-mix(in srgb,var(--c) 50%,black)}
@supports (color:oklch(from red l c h)){.hsf .w-robot{--c:oklch(from var(--own) max(l,.52) c h)}}
.hsf .w-halo{fill:var(--purple)}
.hsf .w-halo .w-glow{opacity:.16}
.hsf .w-halo[data-level="2"] .w-glow{opacity:.28}
.hsf .w-halo[data-level="3"] .w-glow{opacity:.42}
.hsf .w-halo g{--house-dur:6s;animation:hsf-w-halo 6s ease-in-out infinite}
.hsf .w-tile image{image-rendering:auto}
.hsf .w-letters{font-family:var(--font);font-weight:800;fill:var(--l)}
.hsf :is(.w-call,.w-turned,.w-bar){visibility:hidden}
.hsf .is-mine:not(.moving) .w-call,.hsf .is-blocked .w-bar{visibility:visible}
.hsf .is-mine:not(.moving) .w-hand:not(.w-tool){visibility:hidden}
.hsf .is-mine .w-call,.hsf .is-mine .w-tool{--house-dur:1.6s;animation:hsf-w-nod 1.6s steps(1) var(--delay) infinite}
.hsf .w-eyes{--house-dur:4s;animation:hsf-w-blink 4s steps(1) var(--delay) infinite}
.hsf .w-float{--house-dur:2.1s;animation:hsf-w-float 2.1s steps(1) var(--delay) infinite}
.hsf .w-blade{--house-dur:.24s;animation:hsf-w-turn .24s steps(1) infinite}
.hsf .w-blade.w-turned{animation-delay:-.12s}
.hsf .is-work:not(.act-idle) .w-hand{--house-dur:.9s;animation:hsf-w-type .9s steps(1) var(--delay) infinite}
.hsf .is-work:not(.act-idle) .w-tool{animation-name:hsf-w-press}
.hsf .is-work.act-run .w-hand{--house-dur:.5s;animation-duration:.5s}
.hsf .is-work.act-think .w-hand{--house-dur:2.4s;animation-duration:2.4s}
.hsf :is(.is-work,.is-ready):not(.act-idle) .w-head{--house-dur:2.6s;animation:hsf-w-nod 2.6s steps(1) var(--delay) infinite}
.hsf .moving :is(.w-leg,.w-track){--house-dur:.36s;animation:hsf-w-lift .36s steps(1) infinite}
.hsf .moving .w-track{--house-dur:.3s;animation-name:hsf-w-turn}
.hsf .moving :is(.w-other,.w-track.w-turned){animation-delay:-.18s}
.hsf .is-scheduled .w-robot{filter:saturate(.5) brightness(.72)}
.hsf .is-blocked .w-robot>g:not(.w-bar){filter:saturate(.35) brightness(.8)}
.hsf .is-blocked .w-robot{--eye:#ff8578}
.hsf .stale .w-robot{filter:saturate(.45)}
.hsf :is(.is-scheduled,.stale,.act-idle) .w-robot{--eye:#66727e}
.hsf :is(.is-scheduled,.stale,.act-idle,.is-blocked):not(.moving) :is(.w-blade,.w-float,.w-eyes){animation:none}
.hsf .shop .delivered .bot-parcel{left:auto;right:-2px;top:44%;width:18px;height:15px}
@media (prefers-reduced-motion:reduce){.hsf .house *{animation-duration:var(--house-dur)!important;animation-iteration-count:var(--house-loop,infinite)!important}}
@keyframes hsf-w-halo{0%,to{opacity:.5}50%{opacity:1}}
@keyframes hsf-w-belt{to{stroke-dashoffset:-14}}
@keyframes hsf-w-land{from{transform:translateY(-6px);opacity:0}}
@keyframes hsf-w-lift{50%,99%{transform:translateY(-1px)}}
@keyframes hsf-w-nod{50%,99%{transform:translateY(1px)}}
@keyframes hsf-w-float{50%,99%{transform:translateY(-1px)}}
@keyframes hsf-w-type{0%{transform:none}25%{transform:translateY(-2px)}50%{transform:translateY(-1px)}75%{transform:translateY(-3px)}}
@keyframes hsf-w-press{0%{transform:none}25%{transform:translateY(2px)}50%{transform:none}75%{transform:translateY(1px)}}
@keyframes hsf-w-turn{0%{visibility:visible}50%,to{visibility:hidden}}
@keyframes hsf-w-blink{0%{opacity:1}94%,to{opacity:0}}
@keyframes hsf-bot-breathe{50%{transform:translateY(5%)}}
@keyframes hsf-bot-look{0%,60%{transform:none}66%{transform:translateX(-14%)}80%{transform:translateX(14%)}94%{transform:none}97%{transform:scaleY(.2)}}
@keyframes hsf-bot-type{from{transform:translateY(-22%)}to{transform:none}}
@keyframes hsf-bot-scan{0%,100%{transform:translateX(-9%)}50%{transform:translateX(9%)}}
@keyframes hsf-bot-mouse{0%,100%{transform:none}30%{transform:translate(35%,-10%)}65%{transform:translate(-15%,6%)}}
@keyframes hsf-bot-tilt{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes hsf-bot-raise{0%,100%{transform:translateY(-62%)}50%{transform:translateY(-84%)}}
@keyframes hsf-bot-call{0%,70%,100%{transform:none}82%{transform:translateY(-3px)}}
@keyframes hsf-bot-z{0%,100%{transform:none;opacity:0}50%{transform:translate(2px,-4px);opacity:1}}
@keyframes hsf-bot-wave{from{transform:scale(.4);opacity:1}to{transform:scale(1.7);opacity:0}}
@keyframes hsf-bot-roll{50%{transform:translateY(-3%)}}
@keyframes hsf-bot-spin{to{transform:rotate(360deg)}}
@keyframes hsf-s-grow{from{transform:scaleX(.1)}60%,to{transform:none}}
@keyframes hsf-s-scroll{to{transform:translateY(-15px)}}
@keyframes hsf-s-read{to{transform:translateY(8px)}}
@keyframes hsf-s-globe{from{transform:scaleX(1)}to{transform:scaleX(.15)}}
@keyframes hsf-s-blink{50%{opacity:0}}
@keyframes hsf-house-pop{0%{opacity:1;transform:none}70%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y))}}
.hsf .house span.house-bot,.hsf .house span.house-more{cursor:default}
.hsf .house span.house-more{display:grid;place-items:center}
.hsf .about{position:absolute;z-index:20;display:grid;max-width:min(260px,calc(100% - 8px));padding:8px 12px;border:1px solid var(--line-strong);border-radius:var(--r-control);background:var(--bg);color:var(--ink);font-size:14px;box-shadow:0 8px 22px color-mix(in srgb,black 30%,transparent)}
.hsf .about-name{display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}
.hsf .about svg{flex:none}
.hsf .about a{display:flex;align-items:center;gap:8px;min-height:44px;color:inherit;text-decoration:none}
.hsf .about a:last-child{margin-bottom:-8px}
.hsf .about a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:underline;text-underline-offset:3px}
`;
