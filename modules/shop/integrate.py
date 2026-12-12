"""Embed the gift shop in the generated FamilyPoints homepage."""
from pathlib import Path


MODULE = Path(__file__).parent
OLD_HANDLER = """$('bShop').onclick=function(){
 const gifts=S.prizes.map(name=>'<li class="rv">'+esc(name)+'</li>').join('');
 modal('🛒 兑换商店',gifts ? '<ul class="shop-gifts">'+gifts+'</ul>' : '<p>家长还没添加礼物。</p>',false);
};"""


def apply(html: str) -> str:
    if "/* FamilyPoints gift shop */" in html:
        return html
    if html.count(OLD_HANDLER) != 1:
        raise ValueError("Cannot locate the original gift shop")
    return html.replace(OLD_HANDLER, (MODULE / "shop.js").read_text(encoding="utf-8"))
