"""Embed the child review queue and daily task editor in the built homepage."""

from pathlib import Path


HERE = Path(__file__).resolve().parent
MARKER = '<style id="fp-parent-style">'


def apply(html: str) -> str:
    if MARKER in html:
        return html

    def change(old: str, new: str) -> None:
        nonlocal html
        if html.count(old) != 1:
            raise ValueError(f"Expected one FamilyPoints parent anchor: {old[:70]!r}")
        html = html.replace(old, new, 1)

    css = (HERE / "parent.css").read_text(encoding="utf-8")
    js = (HERE / "parent.js").read_text(encoding="utf-8")
    change("</head>", f"{MARKER}\n{css}</style>\n</head>")
    change("function childSettings(i) {", js + "\nfunction childSettings(i) {")
    change("gate('家长设置',settings)", "recentlyVerified()?fpParentOpen():gate('家长设置',fpParentOpen)")

    change(" if(a==='ok'||a==='no')k.e[j].s=a;\n else if(a==='rmimg')", """ if(a==='parent-view'){
   parentChildView=b.dataset.view;
   settings();
   dlg.querySelector('[data-view="'+parentChildView+'"]')?.focus();
   return;
 }
 if(a==='star-plus'||a==='star-minus'){fpAdjustStars(k,i,a==='star-plus'?1:-1,a);return}
 if(a==='profile-child'&&k&&parentSection==='profile'){
   parentProfileChild=i;
   settings();
   dlg.querySelector('[data-a="profile-child"][data-i="'+i+'"]')?.focus();
   return;
 }
 if(a==='gift-save'||a==='gift-remove'){editGift(k,j,a);return}
 if(a==='fp-parent-edit'){fpParentEdit(k,i,j);return}
 if(a==='fp-parent-back'){fpParentReturn(i,j);return}
 if(a==='avatar-cancel'){settings();return}
 if(a==='avatar-position'&&k?.img){editAvatarPosition(k,k.img,avatarPosition(k));return}
 if(a==='dt'&&k?.tasks[j]){
   confirmParentDelete(k.tasks[j].t,()=>k.tasks.splice(j,1));
   return;
 }
 if(a==='rmimg'&&k?.img){
   confirmParentDelete('当前头像',()=>{k.img='';delete k.avatarPosition});
   return;
 }
 if(a==='rmimg')""")
    change(" if(a==='rmimg')k.img='';\n else if(a==='dt')k.tasks.splice(j,1);\n else if(a==='at')", " if(a==='at')")
    change(" save();render();settings()};", " save();render();refreshParentSettings(window.scrollY,'nt'+i)};")
    return html
