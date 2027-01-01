// Container dimensions follow the exported game's viewport, including Studio.
export const broadcast = `
.p9 {position:absolute;inset:0;pointer-events:none;color:#fff5dc;font:600 14px/1.22 system-ui,sans-serif;user-select:none;
 --paper:#fff3d5;--ink:#07172b;--gold:#ffcd64;--sea:#55eed4;--fire:#ff6d51;
 container:pier / size;background:linear-gradient(180deg,#0512228c,transparent 17%,transparent 80%,#071223cd);font-variant-numeric:tabular-nums}
.p9[hidden],.p9 [hidden]{display:none!important}
.p9 *{box-sizing:border-box}
.p9 button,.p9 input{pointer-events:auto;touch-action:none;cursor:pointer;accent-color:var(--gold)}
.p9 button{display:inline-flex;justify-content:center;align-items:center;gap:6px;border:1px solid #fff2ce57;padding:7px 11px;
 color:var(--paper);background:#09192fee;box-shadow:0 3px 7px #03101e33;font:inherit;font-size:13px;min-height:41px;border-radius:6px;
 overflow-wrap:anywhere;line-height:1.1;-webkit-tap-highlight-color:transparent}
.p9 button:hover,.p9 button[aria-pressed=true]{background:#1c3c52;border-color:#fff4d4}
.p9 button:active,.p9 button.pressed{background:#316577;transform:translateY(1px)}
.p9 button:focus-visible,.p9 input:focus-visible{outline:3px solid white;outline-offset:2px}
.p9 button:disabled{opacity:.58;pointer-events:none}
.p9 button.primary{background:var(--gold);color:var(--ink);border-color:#ffdb8b;letter-spacing:.01em;font-weight:850}
.p9 button.primary:hover{background:#ffe7a9}
.p9 kbd{font:800 11px/1 system-ui,sans-serif;min-width:19px;padding:4px;color:var(--gold);background:#14273e;border:1px solid #ffffff40;border-radius:4px}
.p9 .bug{position:absolute;top:13px;left:50%;transform:translateX(-50%);width:min(70%,730px);display:grid;grid-template-columns:1fr minmax(93px,auto) 1fr;gap:4px;direction:ltr;
 filter:drop-shadow(0 3px 7px #1015284d)}
.p9 .corner{background:linear-gradient(100deg,#07162aeb,#071627f7);min-width:0;display:flex;flex-direction:column;padding:6px 9px 7px;gap:3px;border-top:2px solid var(--team)}
.p9 .corner:first-child{--team:var(--sea);border-radius:5px 0 0 5px}
.p9 .corner:last-child{--team:var(--fire);border-radius:0 5px 5px 0}
.p9 .name{display:flex;align-items:center;gap:6px;margin-bottom:1px;justify-content:space-between}
.p9 .name b{font-weight:860;letter-spacing:.035em;font-size:clamp(13px,1.35cqw,18px);text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.p9 .name strong{font-weight:900;color:var(--team);font-size:17px}
.p9 .corner:last-child .name{flex-direction:row-reverse}
.p9 .bar{background:#ffffff24;height:7px;position:relative;overflow:hidden;border-radius:1px}
.p9 .bar>i{background:var(--team);height:100%;display:block;transform-origin:left center}
.p9 .corner:last-child i{transform-origin:right center}
.p9 .bar:last-child{height:3px}
.p9 .bar:last-child>i{background:#ffd57b}
.p9 .clock{display:grid;place-items:center;align-content:center;gap:1px;background:var(--gold);color:var(--ink);padding:4px 12px;text-align:center}
.p9 .clock small,.p9 .sheet small{font-size:10px;font-weight:860;text-transform:uppercase;letter-spacing:.11em}
.p9 .clock strong{font-weight:930;font-size:21px;line-height:1.06}
.p9 .tools{display:flex;position:absolute;left:12px;top:12px;gap:5px;direction:ltr}
.p9 .tools button{padding:0;min-width:42px;min-height:43px;background:#08182ceb;border-radius:11px}
.p9 .tools button:hover,.p9 .tools button[aria-pressed=true]{background:#1a4056}
.p9 .tools svg{width:21px;height:21px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linejoin:round;stroke-linecap:round}
.p9 .notice{position:absolute;top:82px;left:50%;transform:translateX(-50%);display:flex;align-items:center;text-align:center;justify-content:center;
 gap:8px;max-width:80%;font-weight:850;font-size:14px;box-shadow:0 2px 9px #10223530;padding:6px 13px;background:#091932e6;border-radius:3px;
 border-bottom:2px solid var(--gold)}
.p9 .notice[data-side="0"]{color:var(--sea);border-color:currentColor}
.p9 .notice[data-side="1"]{color:#ff9d77;border-color:currentColor}
.p9 .notice:empty,.p9 .coach:empty{display:none}
@container pier (min-width:581px){
 .p9.first .notice{top:20%;left:auto;right:4%;max-width:26%;transform:none}
}
.p9 .rail{position:absolute;bottom:max(12px,env(safe-area-inset-bottom));left:1.6%;width:96.8%;display:flex;flex-direction:column;align-items:center;gap:9px}
.p9 .strip{display:flex;align-items:center;justify-content:center;gap:9px;max-width:100%}
.p9 .coach{font-size:14px;font-weight:720;text-align:center;padding:7px 13px;background:#061426d9;border-radius:4px;max-width:57cqw}
.p9 .deck{display:flex;direction:ltr;justify-content:center;gap:5px;max-width:100%}
.p9 .deck button{min-width:0;min-height:45px;padding:6px 11px;background:#09192fd9}
.p9 .deck button:nth-child(5),.p9 .deck button:nth-child(9){margin-left:9px}
.p9 .deck button svg{display:none;width:20px;height:20px;fill:none;stroke:var(--gold);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@container pier (max-width:1300px){
 .p9 .deck button svg{display:block}
 .p9 .deck button:is([data-action=circleLeft],[data-action=circleRight]) span{display:none}
}
.p9 .deck button:hover{background:#19374c}
.p9 .deck button.pressed,.p9 .deck button:active{background:#245969}
.p9 .deck button.use{border-color:var(--gold);box-shadow:inset 0 -3px 0 var(--gold)}
.p9 .reel{display:flex;align-items:center;justify-content:center;gap:8px;direction:ltr;max-width:100%;padding:9px 13px;background:#07152bee;border-radius:6px}
.p9 .reel input{width:min(46cqw,530px);min-width:50px;height:38px}
.p9 .sheet{position:absolute;right:4%;top:51%;transform:translateY(-50%);width:min(39%,390px);
 max-height:calc(100% - 158px);overflow:auto;overscroll-behavior:contain;pointer-events:auto;
 color:var(--paper);background:#07162af5;padding:20px 22px;border-top:4px solid var(--gold);box-shadow:0 12px 44px #08112638;border-radius:6px}
.p9 .sheet[data-mode=pause],.p9 .sheet[data-mode=result]{right:50%;transform:translate(50%,-50%);text-align:center;width:min(88%,390px)}
.p9 .sheet small{color:var(--gold)}
.p9 .sheet h2{margin:6px 0;font-size:clamp(20px,3cqw,33px);font-weight:900;letter-spacing:-.04em}
.p9 .sheet p{font-size:14px;line-height:1.45;margin:10px 0}
.p9 .sheet button{display:flex;width:100%;margin-top:7px;padding:10px}
.p9 .stats{display:flex;justify-content:space-between;padding:7px 0;gap:9px;font-size:13px;border-bottom:1px solid #ffffff28}
.p9 .stats strong{color:var(--gold)}
.p9 .sheet .check{display:flex;gap:9px;align-items:center;text-align:start;padding:7px 0;cursor:pointer}
.p9 .check input{width:19px;height:19px}
.p9[dir=rtl] .coach,.p9[dir=rtl] .clock,.p9[dir=rtl] button,.p9[dir=rtl] .sheet,.p9[dir=rtl] .notice{direction:rtl}
@container pier (max-width:1000px){
 .p9 .bug{width:calc(100% - 296px)}
 .p9 .deck button{padding:5px;gap:4px;font-size:12px}
 .p9 .deck button:nth-child(5),.p9 .deck button:nth-child(9){margin-left:2px}
}
@container pier (max-width:820px){
 .p9 .bug{width:calc(100% - 164px);left:83px;transform:none;grid-template-columns:1fr minmax(70px,auto) 1fr;gap:2px}
 .p9 .tools{flex-direction:column;gap:4px}
 .p9 .deck button{flex-direction:column;padding:4px;min-width:43px;min-height:49px;font-size:11px;gap:3px}
 .p9 .clock{padding:4px 6px}
 .p9 .corner{padding:6px}
 .p9 .coach{font-size:12px}
 .p9 .sheet{width:45%;padding:14px}
}
@container pier (max-width:580px){
 .p9 .bug{width:calc(100% - 122px);left:57px;top:12px;grid-template-columns:1fr minmax(52px,auto) 1fr}
 .p9 .name{gap:2px}
 .p9 .name strong,.p9 .clock strong{font-size:14px}
 .p9 .name b{font-size:clamp(9px,2.62cqw,11px);letter-spacing:0}
 .p9 .corner{padding:5px 4px}
 .p9 .clock{padding:3px 4px;max-width:19cqw}
 .p9 .clock small{font-size:9px;letter-spacing:0;overflow-wrap:anywhere}
 .p9 .tools{left:7px}
 .p9 .notice{top:71px;font-size:12px;max-width:70%;width:max-content}
 .p9 .rail{width:96%;left:2%;gap:6px}
 .p9 .strip{gap:5px}
 .p9 .coach{font-size:12px;padding:6px 8px}
 .p9 .strip button{min-height:43px;max-width:38cqw;font-size:12px}
 .p9 .deck{width:100%;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:repeat(2,1fr);gap:4px}
 .p9 .deck button{padding:5px 1px;min-width:0;min-height:45px;font-size:11px;overflow-wrap:anywhere}
 .p9 .deck button:nth-child(5),.p9 .deck button:nth-child(9){margin-left:0}
 .p9 .deck button:nth-child(11){grid-column:span 2}
 .p9 .deck kbd,.p9 .strip kbd{display:none}
 .p9 .deck button:nth-child(-n+2) kbd{display:block}
 .p9 .sheet{width:94%;max-height:47%;top:auto;transform:none;right:3%;bottom:14px;padding:13px}
 .p9 .sheet[data-mode=pause],.p9 .sheet[data-mode=result]{top:52%;bottom:auto;max-height:72%}
 .p9 .sheet p{margin:6px 0;font-size:13px}
 .p9 .reel{flex-wrap:wrap;gap:4px;padding:5px}
 .p9 .reel input{width:55cqw}
}
@container pier (max-height:510px){
 .p9 .bug{top:5px;left:50%;transform:translateX(-50%);width:62%;gap:2px}
 .p9 .bug .corner{padding:2px 5px}
 .p9 .bar{height:4px}
 .p9 .notice{top:49px;font-size:11px;padding:4px 9px}
 .p9 .tools{top:6px;left:6px}
 .p9 .tools button{min-height:35px;min-width:35px}
 .p9 .rail{bottom:5px;gap:4px}
 .p9 .deck button,.p9 .strip button{min-height:36px;font-size:11px;padding:3px 6px}
 .p9 .deck kbd,.p9 .strip kbd{display:none}
 .p9 .coach{padding:4px;font-size:11px}
 .p9 .strip{position:absolute;bottom:calc(100% + 8px);right:0;flex-direction:column;align-items:end}
 .p9 .coach{max-width:29cqw}
 .p9 .strip button{max-width:27cqw}
 .p9 .sheet{top:54%;transform:translateY(-50%);max-height:74%;bottom:auto}
 .p9 .sheet p,.p9 .sheet button{font-size:12px;margin:5px 0}
}
`;
