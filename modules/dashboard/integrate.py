from pathlib import Path


def apply(html):
    module = Path(__file__).parent
    start = html.index('<main class="wrap"')
    dialog = html.index('<dialog id="dlg"', start)
    script_start = html.index('<script>', dialog)
    end = html.index('</script>', script_start) + len('</script>')
    page = (module / 'dashboard.html').read_text(encoding='utf-8')
    panel = html[dialog:script_start].replace('aria-label="关闭弹窗">×', 'aria-label="返回日历">返回').replace(
        '<dialog id="dlg">', '<dialog id="dlg" aria-labelledby="dt">').replace('<h3 id="dt">', '<h3 id="dt" tabindex="-1">')
    page = page.replace('<!-- feature-panel -->', panel)
    html = html[:start] + page + html[script_start:end] + '\n</body>\n</html>\n'
    html = html.replace("document.querySelector('main').inert=", "setLocked(")
    html = html.replace("setLocked(true;", "setLocked(true);").replace("setLocked(false;", "setLocked(false);")
    html = html.replace(" if(!dlg.open)dlg.showModal()}",
        " if(!dlg.open)openFeaturePanel(auth)}")
    html = html.replace("function modal(title,html,okText,fn){",
        "function modal(title,html,okText,fn,auth=false){if(auth&&dlg.open)closeFeaturePanel();")
    html = html.replace("$('dcancel').onclick=function(){dlg.close()};",
        "$('dcancel').onclick=()=>{if(ready)closeFeaturePanel()};")
    html = html.replace("$('dt').textContent=title;", "$('dcancel').hidden=!ready;$('dt').textContent=title;")
    html = html.replace("dlg.close();next()", "closeFeaturePanel();next()")
    html = html.replace("function bal(k){return k.e.reduce(function(a,x){return x.s==='ok'?a+x.p:a},0)}", "")
    start = html.index('function fpCalendarProgress')
    end = html.index('function pw(', start)
    script = (module / 'dashboard.js').read_text(encoding='utf-8')
    html = html[:start] + script + '\n' + html[end:]
    css = (module / 'dashboard.css').read_text(encoding='utf-8')
    return html.replace('</head>', '<style>\n' + css + '</style>\n</head>', 1)
