from pathlib import Path


def apply(html):
    module = Path(__file__).parent
    start = html.index('<main class="wrap"')
    dialog = html.index('<dialog id="dlg"', start)
    end = html.index('</script>', dialog) + len('</script>')
    page = (module / 'dashboard.html').read_text(encoding='utf-8')
    html = html[:start] + page + html[dialog:end] + '\n</body>\n</html>\n'
    start = html.index('function fpCalendarProgress')
    end = html.index('function pw(', start)
    script = (module / 'dashboard.js').read_text(encoding='utf-8')
    html = html[:start] + script + '\n' + html[end:]
    css = (module / 'dashboard.css').read_text(encoding='utf-8')
    return html.replace('</head>', '<style>\n' + css + '</style>\n</head>', 1)
