#!/usr/bin/env python3
"""Derive the GitHub Pages index.html from the master (artifact) index.html.
Usage: build-github.py MASTER OUT. Adds icon/manifest head tags and opens external links in a new tab."""
import re, sys
src, out = sys.argv[1], sys.argv[2]
t = open(src).read()
HEAD = '''<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png?v=5">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png?v=5">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png?v=5">
<link rel="manifest" href="manifest.webmanifest?v=5">
<meta name="apple-mobile-web-app-title" content="Metal Radar">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#0f0e0d">
'''
if 'apple-touch-icon' not in t:
    t = t.replace('<link rel="preconnect"', HEAD + '<link rel="preconnect"', 1)
# every <a ...> whose href is not an in-page anchor gets target=_blank
def f(m):
    tag = m.group(0)
    if 'target=' in tag or re.search(r'href="#', tag):
        return tag
    return tag.replace('<a ', '<a target="_blank" rel="noopener" ', 1)
t = re.sub(r'<a\s[^>]*>', f, t)
t = t.replace('<a class="gsl', '<a target="_blank" class="gsl')
open(out, 'w').write(t)
